import Notification from '../models/Notification.js';
import { getIO } from '../socket.js';

/**
 * Shared notification helper — single centralized trigger point for all real-time events.
 *
 * @param {Object} options
 * @param {string} options.type - 'low_inventory' | 'camp_emergency' | 'volunteer_needed' | 'donation_received' | 'dispatch_complete'
 * @param {string} options.message - High impact text notification
 * @param {string} [options.recipientRole='coordinator'] - 'admin' | 'coordinator' | 'volunteer' | 'donor' | 'all'
 * @param {string} [options.campId=null] - Specific camp room ID if camp-scoped alert
 * @param {string} [options.relatedId=null] - Document reference ID
 */
export const notify = async ({
  type,
  message,
  recipientRole = 'coordinator',
  campId = null,
  relatedId = null,
}) => {
  try {
    // 1. Persist notification document to MongoDB
    const notificationDoc = await Notification.create({
      type,
      message,
      recipientRole,
      relatedId,
      read: false,
    });

    // 2. Emit real-time alert via Socket.IO
    const io = getIO();
    if (io) {
      const eventPayload = {
        notification: notificationDoc,
        timestamp: new Date().toISOString(),
      };

      if (campId) {
        // Emit to specific camp room
        io.to(`camp:${campId}`).emit('notification', eventPayload);
        console.log(`[Notify] Emitted notification to camp:${campId}`);
      }

      if (recipientRole === 'all') {
        // Broadcast to all clients
        io.emit('notification', eventPayload);
        console.log('[Notify] Broadcasted notification to all connected clients');
      } else if (recipientRole) {
        // Emit to specific role room (e.g. 'role:coordinator', 'role:admin')
        io.to(`role:${recipientRole}`).emit('notification', eventPayload);
        console.log(`[Notify] Emitted notification to room role:${recipientRole}`);
      }
    }

    return notificationDoc;
  } catch (error) {
    console.error('[Notification Service Error]:', error);
  }
};
