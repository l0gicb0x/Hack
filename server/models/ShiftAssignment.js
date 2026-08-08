import mongoose from 'mongoose';

const shiftAssignmentSchema = new mongoose.Schema(
  {
    shiftId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shift',
      required: true,
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      required: true,
    },
    checkIn: {
      type: Date,
      default: null,
    },
    checkOut: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['assigned', 'checked_in', 'completed', 'cancelled'],
      default: 'assigned',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent assigning the same volunteer to the exact same shift twice
shiftAssignmentSchema.index({ shiftId: 1, volunteerId: 1 }, { unique: true });

const ShiftAssignment = mongoose.model('ShiftAssignment', shiftAssignmentSchema);

export default ShiftAssignment;
