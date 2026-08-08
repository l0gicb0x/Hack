import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['low_inventory', 'camp_emergency', 'volunteer_needed', 'donation_received', 'dispatch_complete'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    recipientRole: {
      type: String,
      enum: ['admin', 'coordinator', 'volunteer', 'donor', 'all'],
      default: 'coordinator',
    },
    read: {
      type: Boolean,
      default: false,
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
