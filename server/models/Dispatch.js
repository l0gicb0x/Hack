import mongoose from 'mongoose';

const dispatchItemSchema = new mongoose.Schema({
  inventoryItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'InventoryItem',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
});

const dispatchSchema = new mongoose.Schema(
  {
    dispatchCode: {
      type: String,
      required: true,
      unique: true,
      default: () => `DISP-${Math.floor(100000 + Math.random() * 900000)}`,
    },
    campId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camp',
      required: [true, 'Destination relief camp is required'],
    },
    items: [dispatchItemSchema],
    status: {
      type: String,
      enum: ['reserved', 'packed', 'in_transit', 'delivered', 'cancelled'],
      default: 'reserved',
    },
    stageTimestamps: {
      reservedAt: { type: Date, default: Date.now },
      packedAt: { type: Date, default: null },
      inTransitAt: { type: Date, default: null },
      deliveredAt: { type: Date, default: null },
      cancelledAt: { type: Date, default: null },
    },
    notes: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Dispatch = mongoose.model('Dispatch', dispatchSchema);

export default Dispatch;
