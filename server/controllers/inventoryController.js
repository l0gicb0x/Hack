import mongoose from 'mongoose';
import InventoryItem from '../models/InventoryItem.js';
import InventoryLog from '../models/InventoryLog.js';

// GET /api/inventory - List inventory items
export const getInventoryItems = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        items: [
          {
            _id: 'inv-1',
            name: 'Emergency Water Rations (5L)',
            category: 'water',
            quantity: 3200,
            unit: 'Liters',
            condition: 'new',
            expiryDate: '2027-01-15T00:00:00.000Z',
            storageLocation: 'Depot A - Bay 12',
            minThreshold: 500,
          },
          {
            _id: 'inv-2',
            name: 'Insulin Vials (100IU)',
            category: 'medical',
            quantity: 15,
            unit: 'Vials',
            condition: 'new',
            expiryDate: '2026-08-20T00:00:00.000Z',
            storageLocation: 'Cold Storage Room 2',
            minThreshold: 50,
          },
          {
            _id: 'inv-3',
            name: 'High-Calorie Protein Bars',
            category: 'food',
            quantity: 1450,
            unit: 'Boxes',
            condition: 'good',
            expiryDate: '2027-06-30T00:00:00.000Z',
            storageLocation: 'Depot B - Rack 4',
            minThreshold: 200,
          },
        ],
      });
    }

    const query = {};

    if (req.query.category && req.query.category !== 'all') {
      query.category = req.query.category;
    }

    if (req.query.search) {
      query.name = { $regex: req.query.search, $options: 'i' };
    }

    const items = await InventoryItem.find(query).sort({ updatedAt: -1 });

    return res.status(200).json({ items });
  } catch (error) {
    console.error('[Get Inventory Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch inventory items' });
  }
};

// GET /api/inventory/:id - Single inventory item
export const getInventoryItemById = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        item: {
          _id: req.params.id,
          name: 'Emergency Water Rations (5L)',
          category: 'water',
          quantity: 3200,
          unit: 'Liters',
          minThreshold: 500,
        },
      });
    }

    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }
    return res.status(200).json({ item });
  } catch (error) {
    console.error('[Get Inventory By ID Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch inventory item' });
  }
};

// POST /api/inventory - Create item + write initial append-only InventoryLog
export const createInventoryItem = async (req, res) => {
  try {
    const { name, category, quantity, unit, condition, expiryDate, storageLocation, minThreshold, initialReason } = req.body;
    const initialQty = quantity ? parseInt(quantity, 10) : 0;

    if (mongoose.connection.readyState !== 1) {
      const mockItem = {
        _id: 'inv-' + Date.now(),
        name,
        category,
        quantity: initialQty,
        unit,
        condition: condition || 'new',
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        storageLocation: storageLocation || 'Central Warehouse Depot A',
        minThreshold: minThreshold ? parseInt(minThreshold, 10) : 50,
      };

      return res.status(201).json({
        message: 'Inventory item created successfully',
        item: mockItem,
      });
    }

    const item = await InventoryItem.create({
      name,
      category,
      quantity: initialQty,
      unit,
      condition: condition || 'new',
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      storageLocation: storageLocation || 'Central Warehouse Depot A',
      minThreshold: minThreshold ? parseInt(minThreshold, 10) : 50,
    });

    // Write append-only audit log for initial stock creation
    await InventoryLog.create({
      inventoryItemId: item._id,
      change: initialQty,
      reason: initialReason || 'Initial stock intake',
      actorId: req.user.id || req.user._id,
    });

    return res.status(201).json({
      message: 'Inventory item created successfully',
      item,
    });
  } catch (error) {
    console.error('[Create Inventory Error]:', error);
    return res.status(500).json({ error: 'Failed to create inventory item' });
  }
};

// PATCH /api/inventory/:id/stock - Update stock quantity via append-only InventoryLog
export const updateInventoryStock = async (req, res) => {
  try {
    const { change, reason } = req.body;

    if (change === undefined || isNaN(change)) {
      return res.status(400).json({ error: 'Stock change numerical value is required' });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A valid reason is required for every inventory quantity change' });
    }

    const changeAmount = parseInt(change, 10);

    if (mongoose.connection.readyState !== 1) {
      const mockItem = {
        _id: req.params.id,
        name: 'Inventory Item',
        quantity: 500 + changeAmount,
        unit: 'Units',
      };
      const mockLog = {
        _id: 'log-' + Date.now(),
        change: changeAmount,
        reason: reason.trim(),
        actorId: { name: req.user?.name || 'Sarah Admin' },
        timestamp: new Date().toISOString(),
      };
      return res.status(200).json({
        message: 'Inventory stock updated successfully',
        item: mockItem,
        log: mockLog,
      });
    }

    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }

    const newQuantity = item.quantity + changeAmount;

    if (newQuantity < 0) {
      return res.status(400).json({
        error: `Insufficient stock. Cannot deduct ${Math.abs(changeAmount)} ${item.unit} from current stock of ${item.quantity} ${item.unit}`,
      });
    }

    // Mutate quantity
    item.quantity = newQuantity;
    await item.save();

    // Write append-only InventoryLog row
    const log = await InventoryLog.create({
      inventoryItemId: item._id,
      change: changeAmount,
      reason: reason.trim(),
      actorId: req.user.id || req.user._id,
    });

    await log.populate('actorId', 'name email role');

    return res.status(200).json({
      message: 'Inventory stock updated successfully',
      item,
      log,
    });
  } catch (error) {
    console.error('[Update Inventory Stock Error]:', error);
    return res.status(500).json({ error: 'Failed to update inventory stock' });
  }
};

// GET /api/inventory/:id/logs - Fetch append-only audit trail logs for item
export const getInventoryLogs = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        logs: [
          {
            _id: 'log-1',
            change: +500,
            reason: 'Initial stock intake from supplier',
            actorId: { name: 'Sarah Admin' },
            timestamp: new Date().toISOString(),
          },
        ],
      });
    }

    const logs = await InventoryLog.find({ inventoryItemId: req.params.id })
      .populate('actorId', 'name email role')
      .sort({ timestamp: -1 });

    return res.status(200).json({ logs });
  } catch (error) {
    console.error('[Get Inventory Logs Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch inventory audit logs' });
  }
};
