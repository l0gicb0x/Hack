import cron from 'node-cron';
import InventoryItem from '../models/InventoryItem.js';
import Notification from '../models/Notification.js';
import { notify } from './notify.js';

export const checkLowStockAndExpiry = async () => {
  try {
    console.log('[Cron Service] Running scheduled inventory low-stock & expiry check...');

    // 1. Check low stock items (quantity < minThreshold)
    const lowStockItems = await InventoryItem.find({
      $expr: { $lt: ['$quantity', '$minThreshold'] },
    });

    for (const item of lowStockItems) {
      const existingNotif = await Notification.findOne({
        type: 'low_inventory',
        relatedId: item._id,
        read: false,
      });

      if (!existingNotif) {
        await notify({
          type: 'low_inventory',
          message: `CRITICAL LOW STOCK: ${item.name} stock (${item.quantity} ${item.unit}) is below minimum threshold (${item.minThreshold} ${item.unit}).`,
          recipientRole: 'coordinator',
          relatedId: item._id,
        });
      }
    }

    // 2. Check expiring items (expiryDate < now + 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const expiringItems = await InventoryItem.find({
      expiryDate: { $ne: null, $lte: sevenDaysFromNow, $gte: new Date() },
    });

    for (const item of expiringItems) {
      const existingNotif = await Notification.findOne({
        type: 'low_inventory',
        relatedId: item._id,
        message: { $regex: 'EXPIRING SOON', $options: 'i' },
        read: false,
      });

      if (!existingNotif) {
        const daysLeft = Math.max(0, Math.ceil((new Date(item.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)));
        await notify({
          type: 'low_inventory',
          message: `EXPIRING SOON: ${item.name} (${item.quantity} ${item.unit}) expires in ${daysLeft} days on ${new Date(item.expiryDate).toLocaleDateString()}.`,
          recipientRole: 'coordinator',
          relatedId: item._id,
        });
      }
    }
  } catch (error) {
    console.error('[Cron Service Error]:', error);
  }
};

export const initScheduledJobs = () => {
  cron.schedule('*/15 * * * *', () => {
    checkLowStockAndExpiry();
  });

  console.log('[Cron Service] Scheduled inventory audit job initialized');
};
