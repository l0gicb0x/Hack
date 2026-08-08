import mongoose from 'mongoose';
import Volunteer from '../models/Volunteer.js';
import Shift from '../models/Shift.js';
import ShiftAssignment from '../models/ShiftAssignment.js';

// GET /api/volunteers - List all volunteers
export const getVolunteers = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        volunteers: [
          {
            _id: 'vol-1',
            userId: { name: 'Elena Volunteer', email: 'volunteer@ngo.org', phone: '+1 (555) 017-3342' },
            skills: ['medical', 'logistics'],
            availability: true,
            transport: true,
            experience: 'Advanced EMT',
          },
          {
            _id: 'vol-2',
            userId: { name: 'Marcus Driver', email: 'marcus@ngo.org', phone: '+1 (555) 443-8811' },
            skills: ['driver', 'logistics'],
            availability: true,
            transport: true,
            experience: 'Heavy Vehicle License',
          },
        ],
      });
    }

    const query = {};
    if (req.query.skill) {
      query.skills = req.query.skill;
    }

    const volunteers = await Volunteer.find(query)
      .populate('userId', 'name email phone role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ volunteers });
  } catch (error) {
    console.error('[Get Volunteers Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch volunteers' });
  }
};

// GET /api/volunteers/shifts - List all shifts with assignments
export const getShifts = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        shifts: [
          {
            _id: 'shift-1',
            campId: { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
            date: '2026-08-08T00:00:00Z',
            timeRange: { start: '2026-08-08T08:00:00Z', end: '2026-08-08T16:00:00Z' },
            roleNeeded: 'Triage Medical Specialist',
            requiredSkill: 'medical',
            maxVolunteers: 3,
            assignedVolunteers: [
              {
                _id: 'assign-1',
                volunteerId: { _id: 'vol-1', userId: { name: 'Elena Volunteer' } },
                status: 'assigned',
              },
            ],
          },
        ],
      });
    }

    const query = {};
    if (req.query.campId) {
      query.campId = req.query.campId;
    }

    const shifts = await Shift.find(query)
      .populate('campId', 'name location')
      .sort({ 'timeRange.start': 1 });

    const shiftsWithAssignments = await Promise.all(
      shifts.map(async (shift) => {
        const assignments = await ShiftAssignment.find({
          shiftId: shift._id,
          status: { $ne: 'cancelled' },
        }).populate({
          path: 'volunteerId',
          populate: { path: 'userId', select: 'name email phone' },
        });

        return {
          ...shift.toObject(),
          assignedVolunteers: assignments,
        };
      })
    );

    return res.status(200).json({ shifts: shiftsWithAssignments });
  } catch (error) {
    console.error('[Get Shifts Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch volunteer shifts' });
  }
};

// POST /api/volunteers/shifts - Create a new shift
export const createShift = async (req, res) => {
  try {
    const { campId, date, startTime, endTime, roleNeeded, requiredSkill, maxVolunteers } = req.body;

    const shiftDate = new Date(date);
    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid start or end time format' });
    }

    if (end <= start) {
      return res.status(400).json({ error: 'Shift end time must be after start time' });
    }

    if (mongoose.connection.readyState !== 1) {
      const mockShift = {
        _id: 'shift-' + Date.now(),
        campId: typeof campId === 'object' ? campId : { _id: campId, name: 'Northern Hope Relief Camp #1' },
        date: shiftDate,
        timeRange: { start, end },
        roleNeeded,
        requiredSkill: requiredSkill || 'logistics',
        maxVolunteers: maxVolunteers ? parseInt(maxVolunteers, 10) : 5,
        assignedVolunteers: [],
      };

      return res.status(201).json({
        message: 'Shift created successfully',
        shift: mockShift,
      });
    }

    const shift = await Shift.create({
      campId,
      date: shiftDate,
      timeRange: { start, end },
      roleNeeded,
      requiredSkill: requiredSkill || 'logistics',
      maxVolunteers: maxVolunteers ? parseInt(maxVolunteers, 10) : 5,
    });

    await shift.populate('campId', 'name location');

    return res.status(201).json({
      message: 'Shift created successfully',
      shift,
    });
  } catch (error) {
    console.error('[Create Shift Error]:', error);
    return res.status(500).json({ error: 'Failed to create shift' });
  }
};

// POST /api/volunteers/shifts/:id/assign - Assign volunteer with DOUBLE-BOOKING OVERLAP CHECK
export const assignVolunteerToShift = async (req, res) => {
  try {
    const { volunteerId } = req.body;
    const shiftId = req.params.id;

    if (!volunteerId) {
      return res.status(400).json({ error: 'Volunteer ID is required' });
    }

    if (mongoose.connection.readyState !== 1) {
      const mockAssignment = {
        _id: 'assign-' + Date.now(),
        shiftId,
        volunteerId: typeof volunteerId === 'object' ? volunteerId : { _id: volunteerId, userId: { name: 'Elena Volunteer' } },
        status: 'assigned',
      };
      return res.status(201).json({
        message: 'Volunteer assigned to shift successfully (mock mode)',
        assignment: mockAssignment,
      });
    }

    const targetShift = await Shift.findById(shiftId).populate('campId', 'name');
    if (!targetShift) {
      return res.status(404).json({ error: 'Shift not found' });
    }

    const targetVolunteer = await Volunteer.findById(volunteerId).populate('userId', 'name email');
    if (!targetVolunteer) {
      return res.status(404).json({ error: 'Volunteer profile not found' });
    }

    // 1. Check max capacity
    const currentAssignmentsCount = await ShiftAssignment.countDocuments({
      shiftId,
      status: { $ne: 'cancelled' },
    });

    if (currentAssignmentsCount >= targetShift.maxVolunteers) {
      return res.status(400).json({ error: 'Shift has already reached maximum volunteer capacity' });
    }

    // 2. CRITICAL DOUBLE-BOOKING CHECK: Query overlapping shift assignments for this volunteer
    const newStart = new Date(targetShift.timeRange.start);
    const newEnd = new Date(targetShift.timeRange.end);

    const existingAssignments = await ShiftAssignment.find({
      volunteerId,
      status: { $ne: 'cancelled' },
    }).populate('shiftId');

    for (const assignment of existingAssignments) {
      if (assignment.shiftId) {
        const existingStart = new Date(assignment.shiftId.timeRange.start);
        const existingEnd = new Date(assignment.shiftId.timeRange.end);

        if (newStart < existingEnd && newEnd > existingStart) {
          const overlapRole = assignment.shiftId.roleNeeded;
          const formattedStart = existingStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const formattedEnd = existingEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          return res.status(400).json({
            error: `DOUBLE-BOOKING CONFLICT: ${targetVolunteer.userId?.name || 'Volunteer'} is already assigned to shift "${overlapRole}" from ${formattedStart} to ${formattedEnd}.`,
          });
        }
      }
    }

    // 3. Create assignment if no overlap conflict
    const assignment = await ShiftAssignment.create({
      shiftId,
      volunteerId,
      status: 'assigned',
    });

    await assignment.populate({
      path: 'volunteerId',
      populate: { path: 'userId', select: 'name email phone' },
    });

    return res.status(201).json({
      message: `Volunteer ${targetVolunteer.userId?.name} assigned to shift successfully`,
      assignment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Volunteer is already assigned to this exact shift' });
    }
    console.error('[Assign Volunteer Error]:', error);
    return res.status(500).json({ error: 'Failed to assign volunteer to shift' });
  }
};

// PATCH /api/volunteers/assignments/:id/checkin - Check-in / Check-out
export const updateAssignmentCheckIn = async (req, res) => {
  try {
    const { action } = req.body;

    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        message: `Volunteer ${action} recorded`,
        assignment: { _id: req.params.id, status: action === 'check_in' ? 'checked_in' : 'completed' },
      });
    }

    const assignment = await ShiftAssignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Shift assignment not found' });
    }

    if (action === 'check_in') {
      assignment.checkIn = new Date();
      assignment.status = 'checked_in';
    } else if (action === 'check_out') {
      assignment.checkOut = new Date();
      assignment.status = 'completed';
    } else {
      return res.status(400).json({ error: 'Action must be check_in or check_out' });
    }

    await assignment.save();

    return res.status(200).json({
      message: `Volunteer ${action} recorded`,
      assignment,
    });
  } catch (error) {
    console.error('[Update CheckIn Error]:', error);
    return res.status(500).json({ error: 'Failed to update check-in status' });
  }
};
