import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Inventory item name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['food', 'medical', 'water', 'clothes', 'shelter'],
      required: [true, 'Category is required'],
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    unit: {
      type: String,
      required: [true, 'Unit of measurement is required (e.g. Kg, Liters, Kits, Tents, Boxes)'],
      trim: true,
    },
    condition: {
      type: String,
      enum: ['new', 'good', 'fair', 'needs_inspection'],
      default: 'new',
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    storageLocation: {
      type: String,
      default: 'Central Warehouse Depot A',
      trim: true,
    },
    minThreshold: {
      type: Number,
      required: true,
      default: 50,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);

export default InventoryItem;
