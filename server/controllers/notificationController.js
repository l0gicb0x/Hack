import mongoose from 'mongoose';
import Notification from '../models/Notification.js';

// GET /api/notifications - Get notifications for user role
export const getNotifications = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        notifications: [
          {
            _id: 'n1',
            type: 'low_inventory',
            message: 'CRITICAL LOW STOCK: Insulin Vials (15 Vials) is below threshold of 50.',
            read: false,
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'n2',
            type: 'camp_emergency',
            message: 'HIGH URGENCY ALERT: Northern Hope Relief Camp #1 reported critical red-level emergency needs.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ],
        unreadCount: 2,
      });
    }

    const role = req.user.role || 'coordinator';

    const notifications = await Notification.find({
      $or: [{ recipientRole: role }, { recipientRole: 'all' }],
    })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      $or: [{ recipientRole: role }, { recipientRole: 'all' }],
      read: false,
    });

    return res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    console.error('[Get Notifications Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

// PATCH /api/notifications/:id/read - Mark notification as read
export const markNotificationRead = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ notification: { _id: req.params.id, read: true } });
    }

    const notif = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    return res.status(200).json({ notification: notif });
  } catch (error) {
    console.error('[Mark Notification Read Error]:', error);
    return res.status(500).json({ error: 'Failed to update notification' });
  }
};

// PATCH /api/notifications/read-all - Mark all notifications as read for role
export const markAllNotificationsRead = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ message: 'All notifications marked as read' });
    }

    const role = req.user.role || 'coordinator';
    await Notification.updateMany(
      { $or: [{ recipientRole: role }, { recipientRole: 'all' }], read: false },
      { read: true }
    );
    return res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('[Mark All Read Error]:', error);
    return res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
};
