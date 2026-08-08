import mongoose from 'mongoose';

const volunteerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    skills: {
      type: [String],
      enum: ['medical', 'driver', 'cook', 'logistics', 'distribution'],
      default: ['logistics'],
    },
    availability: {
      type: Boolean,
      default: true,
    },
    transport: {
      type: Boolean,
      default: false,
    },
    experience: {
      type: String,
      default: 'Intermediate',
    },
  },
  {
    timestamps: true,
  }
);

const Volunteer = mongoose.model('Volunteer', volunteerSchema);

export default Volunteer;
