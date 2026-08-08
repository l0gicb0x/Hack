import mongoose from 'mongoose';
import { calculatePriorityScore } from '../utils/priorityScore.js';

const needItemSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['food', 'water', 'medicine', 'shelter', 'blankets'],
    required: true,
  },
  severity: {
    type: String,
    enum: ['green', 'yellow', 'red'],
    default: 'green',
    required: true,
  },
});

const campSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Camp name is required'],
      trim: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: [true, 'Campaign reference is required'],
    },
    location: {
      address: {
        type: String,
        default: '',
        trim: true,
      },
      lat: {
        type: Number,
        required: true,
        default: 0,
      },
      lng: {
        type: Number,
        required: true,
        default: 0,
      },
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: 1,
    },
    currentPopulation: {
      type: Number,
      default: 0,
      min: 0,
    },
    contactPerson: {
      name: {
        type: String,
        default: '',
      },
      phone: {
        type: String,
        default: '',
      },
    },
    status: {
      type: String,
      enum: ['active', 'full', 'closed'],
      default: 'active',
    },
    needs: [needItemSchema],
    priorityScore: {
      type: Number,
      default: 0,
    },
    highestSeverity: {
      type: String,
      enum: ['green', 'yellow', 'red'],
      default: 'green',
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to automatically compute priorityScore and highestSeverity
campSchema.pre('save', function (next) {
  const { priorityScore, highestSeverity } = calculatePriorityScore(this.needs);
  this.priorityScore = priorityScore;
  this.highestSeverity = highestSeverity;

  // Auto-update status if population reaches or exceeds capacity
  if (this.currentPopulation >= this.capacity && this.status === 'active') {
    this.status = 'full';
  }

  next();
});

const Camp = mongoose.model('Camp', campSchema);

export default Camp;
