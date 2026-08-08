import mongoose from 'mongoose';

const donationItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, required: true },
});

const donationSchema = new mongoose.Schema(
  {
    donationCode: {
      type: String,
      required: true,
      unique: true,
      default: () => `DON-${Math.floor(100000 + Math.random() * 900000)}`,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor',
      required: true,
    },
    type: {
      type: String,
      enum: ['money', 'goods'],
      required: true,
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    items: [donationItemSchema],
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    dispatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispatch',
      default: null, // Linked for impact tracing!
    },
    receiptFileName: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Donation = mongoose.model('Donation', donationSchema);

export default Donation;
