import mongoose from 'mongoose';
import Dispatch from '../models/Dispatch.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryLog from '../models/InventoryLog.js';
import Camp from '../models/Camp.js';
import { notify } from '../services/notify.js';

// GET /api/dispatches - List dispatches
export const getDispatches = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        dispatches: [
          {
            _id: 'disp-1',
            dispatchCode: 'DISP-8901',
            campId: { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
            items: [
              { inventoryItemId: { name: 'Emergency Medical Supplies Kit', unit: 'Kits' }, quantity: 50 },
              { inventoryItemId: { name: 'Emergency Water Rations (5L)', unit: 'Liters' }, quantity: 200 },
            ],
            status: 'in_transit',
            stageTimestamps: {
              reservedAt: '2026-08-07T06:00:00Z',
              packedAt: '2026-08-07T07:15:00Z',
              inTransitAt: '2026-08-07T08:30:00Z',
            },
            createdBy: { name: 'Carlos Coordinator' },
          },
        ],
      });
    }

    const query = {};

    if (req.query.campId) {
      query.campId = req.query.campId;
    }

    if (req.query.status) {
      query.status = req.query.status;
    }

    const dispatches = await Dispatch.find(query)
      .populate('campId', 'name location contactPerson')
      .populate('items.inventoryItemId', 'name category unit quantity')
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ dispatches });
  } catch (error) {
    console.error('[Get Dispatches Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch dispatches' });
  }
};

// GET /api/dispatches/:id - Single dispatch
export const getDispatchById = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        dispatch: {
          _id: req.params.id,
          dispatchCode: 'DISP-8901',
          campId: { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
          items: [],
          status: 'in_transit',
        },
      });
    }

    const dispatch = await Dispatch.findById(req.params.id)
      .populate('campId', 'name location contactPerson')
      .populate('items.inventoryItemId', 'name category unit storageLocation')
      .populate('createdBy', 'name email role');

    if (!dispatch) {
      return res.status(404).json({ error: 'Dispatch record not found' });
    }

    return res.status(200).json({ dispatch });
  } catch (error) {
    console.error('[Get Dispatch By ID Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch dispatch details' });
  }
};

// POST /api/dispatches - Create dispatch with ATOMIC CONDITIONAL UPDATE stock reservation
export const createDispatch = async (req, res) => {
  const { campId, items, notes } = req.body;

  if (!campId) {
    return res.status(400).json({ error: 'Destination relief camp is required' });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Dispatch manifest must contain at least one item' });
  }

  const dispatchCode = `DISP-${Math.floor(100000 + Math.random() * 900000)}`;

  if (mongoose.connection.readyState !== 1) {
    const mockDispatch = {
      _id: 'disp-' + Date.now(),
      dispatchCode,
      campId: typeof campId === 'object' ? campId : { _id: campId, name: 'Northern Hope Relief Camp #1' },
      items: items.map((i) => ({
        inventoryItemId: typeof i.inventoryItemId === 'object' ? i.inventoryItemId : { name: 'Emergency Supplies', unit: 'Kits' },
        quantity: parseInt(i.quantity, 10),
      })),
      status: 'reserved',
      stageTimestamps: { reservedAt: new Date().toISOString() },
      notes: notes || '',
      createdBy: { name: req.user?.name || 'Carlos Coordinator' },
    };

    return res.status(201).json({
      message: 'Dispatch created and inventory stock reserved (mock mode)',
      dispatch: mockDispatch,
    });
  }

  const camp = await Camp.findById(campId);
  if (!camp) {
    return res.status(404).json({ error: 'Destination relief camp not found' });
  }

  const allocatedItems = [];

  try {
    // Attempt ATOMIC CONDITIONAL UPDATE for each item in manifest
    for (const itemReq of items) {
      const { inventoryItemId, quantity } = itemReq;
      const requestedQty = parseInt(quantity, 10);

      if (!inventoryItemId || isNaN(requestedQty) || requestedQty <= 0) {
        throw new Error('Invalid item or quantity in dispatch request');
      }

      // Critical atomic update check: { _id, quantity: { $gte: requestedQty } }
      const updatedItem = await InventoryItem.findOneAndUpdate(
        { _id: inventoryItemId, quantity: { $gte: requestedQty } },
        { $inc: { quantity: -requestedQty } },
        { new: true }
      );

      // If null, stock is insufficient or concurrent request claimed stock
      if (!updatedItem) {
        const itemInfo = await InventoryItem.findById(inventoryItemId);
        const itemName = itemInfo ? itemInfo.name : 'Requested item';
        const currentQty = itemInfo ? itemInfo.quantity : 0;
        const unit = itemInfo ? itemInfo.unit : 'units';
        throw new Error(`Insufficient stock for "${itemName}". Requested: ${requestedQty} ${unit}, Available: ${currentQty} ${unit}`);
      }

      allocatedItems.push({
        inventoryItemId,
        quantity: requestedQty,
        itemName: updatedItem.name,
      });
    }

    // All items atomically reserved successfully! Now create Dispatch document
    const dispatch = await Dispatch.create({
      dispatchCode,
      campId,
      items: items.map((i) => ({
        inventoryItemId: i.inventoryItemId,
        quantity: parseInt(i.quantity, 10),
      })),
      status: 'reserved',
      stageTimestamps: {
        reservedAt: new Date(),
      },
      notes: notes || '',
      createdBy: req.user.id || req.user._id,
    });

    // Write append-only InventoryLog rows for each allocated item
    for (const alloc of allocatedItems) {
      await InventoryLog.create({
        inventoryItemId: alloc.inventoryItemId,
        change: -alloc.quantity,
        reason: `Dispatch reserved (${dispatchCode}) for ${camp.name}`,
        actorId: req.user.id || req.user._id,
      });
    }

    await dispatch.populate('campId', 'name location');
    await dispatch.populate('items.inventoryItemId', 'name category unit');

    return res.status(201).json({
      message: 'Dispatch created and inventory stock atomically reserved',
      dispatch,
    });
  } catch (error) {
    // ROLLBACK: If any item in the loop failed, restore previously allocated items
    for (const alloc of allocatedItems) {
      await InventoryItem.findByIdAndUpdate(alloc.inventoryItemId, {
        $inc: { quantity: alloc.quantity },
      });
    }

    console.error('[Create Dispatch Allocation Rejection]:', error.message);
    return res.status(400).json({ error: error.message || 'Dispatch allocation failed' });
  }
};

// PATCH /api/dispatches/:id/status - Progress status lifecycle or cancel (restores stock)
export const updateDispatchStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = ['reserved', 'packed', 'in_transit', 'delivered', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        message: `Dispatch status updated to ${status}`,
        dispatch: {
          _id: req.params.id,
          dispatchCode: 'DISP-8901',
          status,
        },
      });
    }

    const dispatch = await Dispatch.findById(req.params.id).populate('campId', 'name');
    if (!dispatch) {
      return res.status(404).json({ error: 'Dispatch not found' });
    }

    if (dispatch.status === 'delivered') {
      return res.status(400).json({ error: 'Completed dispatches cannot change status' });
    }

    if (dispatch.status === 'cancelled') {
      return res.status(400).json({ error: 'Cancelled dispatches cannot be reactivated' });
    }

    // Handle cancellation: restore allocated quantities via reverse $inc
    if (status === 'cancelled' && dispatch.status !== 'cancelled') {
      for (const item of dispatch.items) {
        await InventoryItem.findByIdAndUpdate(item.inventoryItemId, {
          $inc: { quantity: item.quantity },
        });

        // Write append-only log for cancellation return
        await InventoryLog.create({
          inventoryItemId: item.inventoryItemId,
          change: +item.quantity,
          reason: `Stock restored due to Cancellation of Dispatch (${dispatch.dispatchCode})`,
          actorId: req.user.id || req.user._id,
        });
      }

      dispatch.stageTimestamps.cancelledAt = new Date();
    } else if (status === 'packed') {
      dispatch.stageTimestamps.packedAt = new Date();
    } else if (status === 'in_transit') {
      dispatch.stageTimestamps.inTransitAt = new Date();
    } else if (status === 'delivered') {
      dispatch.stageTimestamps.deliveredAt = new Date();

      // Centralized notification trigger for completed dispatch
      await notify({
        type: 'dispatch_complete',
        message: `DISPATCH DELIVERED: ${dispatch.dispatchCode} successfully arrived at ${dispatch.campId?.name || 'Relief Camp'}.`,
        recipientRole: 'coordinator',
        campId: dispatch.campId?._id,
        relatedId: dispatch._id,
      });
    }

    dispatch.status = status;
    await dispatch.save();

    await dispatch.populate('campId', 'name location');
    await dispatch.populate('items.inventoryItemId', 'name category unit');

    return res.status(200).json({
      message: `Dispatch status updated to ${status}`,
      dispatch,
    });
  } catch (error) {
    console.error('[Update Dispatch Status Error]:', error);
    return res.status(500).json({ error: 'Failed to update dispatch status' });
  }
};
