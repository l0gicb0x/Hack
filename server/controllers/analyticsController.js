import mongoose from 'mongoose';
import { Parser } from 'json2csv';
import Donation from '../models/Donation.js';
import InventoryItem from '../models/InventoryItem.js';
import Dispatch from '../models/Dispatch.js';
import Camp from '../models/Camp.js';

// GET /api/analytics/overview - Native MongoDB aggregation pipelines ($group, $sum)
export const getAnalyticsOverview = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        donationMetrics: [
          { _id: 'money', totalAmount: 125400, totalCount: 18 },
          { _id: 'goods', totalAmount: 0, totalCount: 6 },
        ],
        inventoryMetrics: [
          { _id: 'water', totalQuantity: 3200, itemCount: 4, minThresholdAvg: 500 },
          { _id: 'food', totalQuantity: 1450, itemCount: 6, minThresholdAvg: 200 },
          { _id: 'medical', totalQuantity: 680, itemCount: 8, minThresholdAvg: 50 },
        ],
        dispatchMetrics: [
          { _id: 'in_transit', totalDispatches: 3 },
          { _id: 'delivered', totalDispatches: 12 },
          { _id: 'reserved', totalDispatches: 2 },
        ],
        campOccupancyMetrics: [
          { _id: 'red', totalCapacity: 1200, totalPopulation: 1100, campsCount: 3 },
          { _id: 'yellow', totalCapacity: 1800, totalPopulation: 1400, campsCount: 5 },
          { _id: 'green', totalCapacity: 2000, totalPopulation: 1200, campsCount: 4 },
        ],
      });
    }

    // 1. Donation Aggregations ($group, $sum)
    const donationMetrics = await Donation.aggregate([
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          totalCount: { $sum: 1 },
        },
      },
    ]);

    // 2. Inventory Aggregations ($group by category, $sum quantity & count)
    const inventoryMetrics = await InventoryItem.aggregate([
      {
        $group: {
          _id: '$category',
          totalQuantity: { $sum: '$quantity' },
          itemCount: { $sum: 1 },
          minThresholdAvg: { $avg: '$minThreshold' },
        },
      },
      { $sort: { totalQuantity: -1 } },
    ]);

    // 3. Dispatch Status Aggregations ($group by status, $sum count)
    const dispatchMetrics = await Dispatch.aggregate([
      {
        $group: {
          _id: '$status',
          totalDispatches: { $sum: 1 },
        },
      },
    ]);

    // 4. Camp Capacity vs Population Aggregations ($group total capacity & total currentPopulation)
    const campOccupancyMetrics = await Camp.aggregate([
      {
        $group: {
          _id: '$highestSeverity',
          totalCapacity: { $sum: '$capacity' },
          totalPopulation: { $sum: '$currentPopulation' },
          campsCount: { $sum: 1 },
        },
      },
    ]);

    return res.status(200).json({
      donationMetrics,
      inventoryMetrics,
      dispatchMetrics,
      campOccupancyMetrics,
    });
  } catch (error) {
    console.error('[Analytics Overview Aggregation Error]:', error);
    return res.status(500).json({ error: 'Failed to run analytics aggregation pipelines' });
  }
};

// GET /api/analytics/export - Streamed CSV Export via json2csv
export const exportAnalyticsCSV = async (req, res) => {
  try {
    const exportType = req.query.type || 'inventory';

    let data = [];
    let fields = [];
    let filename = `analytics-${exportType}-${Date.now()}.csv`;

    if (mongoose.connection.readyState !== 1) {
      data = [
        { ID: 'mock-1', Name: 'Emergency Water Rations (5L)', Category: 'water', Quantity: 3200, Unit: 'Liters' },
      ];
      fields = ['ID', 'Name', 'Category', 'Quantity', 'Unit'];
    } else if (exportType === 'inventory') {
      const items = await InventoryItem.find().lean();
      data = items.map((item) => ({
        ID: item._id,
        Name: item.name,
        Category: item.category,
        Quantity: item.quantity,
        Unit: item.unit,
        StorageLocation: item.storageLocation,
        MinThreshold: item.minThreshold,
        ExpiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : 'N/A',
      }));
      fields = ['ID', 'Name', 'Category', 'Quantity', 'Unit', 'StorageLocation', 'MinThreshold', 'ExpiryDate'];
    } else if (exportType === 'donations') {
      const donations = await Donation.find().populate('donorId', 'name anonymous').populate('campaignId', 'name').lean();
      data = donations.map((don) => ({
        ReceiptCode: don.donationCode,
        Donor: don.donorId?.anonymous ? 'Anonymous Donor' : don.donorId?.name || 'Supporter',
        Type: don.type,
        AmountINR: don.amount,
        Campaign: don.campaignId?.name || 'General Emergency',
        Date: new Date(don.date || don.createdAt).toLocaleDateString(),
      }));
      fields = ['ReceiptCode', 'Donor', 'Type', 'AmountINR', 'Campaign', 'Date'];
    } else if (exportType === 'dispatches') {
      const dispatches = await Dispatch.find().populate('campId', 'name').lean();
      data = dispatches.map((disp) => ({
        DispatchCode: disp.dispatchCode,
        ReliefCamp: disp.campId?.name || 'Camp Reference',
        Status: disp.status,
        ItemsCount: disp.items?.length || 0,
        ReservedDate: disp.stageTimestamps?.reservedAt ? new Date(disp.stageTimestamps.reservedAt).toLocaleDateString() : 'N/A',
      }));
      fields = ['DispatchCode', 'ReliefCamp', 'Status', 'ItemsCount', 'ReservedDate'];
    }

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(data);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (error) {
    console.error('[CSV Export Error]:', error);
    return res.status(500).json({ error: 'Failed to generate CSV export stream' });
  }
};
