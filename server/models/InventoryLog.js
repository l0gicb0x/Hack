import mongoose from 'mongoose';

const inventoryLogSchema = new mongoose.Schema(
  {
    inventoryItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
      index: true,
    },
    change: {
      type: Number,
      required: true, // e.g. +50 for intake, -20 for dispatch/spoilage
    },
    reason: {
      type: String,
      required: [true, 'Reason for inventory quantity change is required'],
      trim: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const InventoryLog = mongoose.model('InventoryLog', inventoryLogSchema);

export default InventoryLog;
