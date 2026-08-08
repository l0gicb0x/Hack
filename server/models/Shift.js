import mongoose from 'mongoose';

const shiftSchema = new mongoose.Schema(
  {
    campId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camp',
      required: [true, 'Relief camp reference is required'],
    },
    date: {
      type: Date,
      required: [true, 'Shift date is required'],
    },
    timeRange: {
      start: {
        type: Date,
        required: [true, 'Shift start time is required'],
      },
      end: {
        type: Date,
        required: [true, 'Shift end time is required'],
      },
    },
    roleNeeded: {
      type: String,
      required: [true, 'Role description is required (e.g. Triage Specialist, Truck Driver, Meal Prep)'],
      trim: true,
    },
    requiredSkill: {
      type: String,
      enum: ['medical', 'driver', 'cook', 'logistics', 'distribution'],
      default: 'logistics',
    },
    maxVolunteers: {
      type: Number,
      default: 5,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

const Shift = mongoose.model('Shift', shiftSchema);

export default Shift;
