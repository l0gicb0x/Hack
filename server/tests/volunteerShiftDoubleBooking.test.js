import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import User from '../models/User.js';
import Shift from '../models/Shift.js';
import ShiftAssignment from '../models/ShiftAssignment.js';
import Volunteer from '../models/Volunteer.js';
import Camp from '../models/Camp.js';
import Campaign from '../models/Campaign.js';
import volunteerRoutes from '../routes/volunteerRoutes.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/volunteers', volunteerRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';

describe('Phase 8 — Volunteer Overlapping Shift Double-Booking Tests', () => {
  let authToken;
  let testVolunteer;
  let shift1;
  let shift2Overlapping;

  beforeEach(async () => {
    const user = await User.create({
      name: 'Shift Coord User',
      email: `shiftcoord-${Date.now()}@test.org`,
      passwordHash: 'hashed',
      role: 'coordinator',
    });

    authToken = jwt.sign(
      { id: user._id, role: 'coordinator' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const volUser = await User.create({
      name: 'Elena Volunteer Test',
      email: `elenavol-${Date.now()}@test.org`,
      passwordHash: 'hashed',
      role: 'volunteer',
    });

    const campaign = await Campaign.create({
      name: 'Shift Campaign',
      location: { address: 'Loc', lat: 0, lng: 0 },
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000),
      createdBy: user._id,
    });

    const camp = await Camp.create({
      name: 'Shift Camp',
      campaignId: campaign._id,
      capacity: 200,
      currentPopulation: 50,
    });

    testVolunteer = await Volunteer.create({
      userId: volUser._id,
      skills: ['medical'],
      availability: true,
    });

    // Shift 1: 08:00 to 12:00
    shift1 = await Shift.create({
      campId: camp._id,
      date: new Date('2026-08-10T00:00:00Z'),
      timeRange: {
        start: new Date('2026-08-10T08:00:00Z'),
        end: new Date('2026-08-10T12:00:00Z'),
      },
      roleNeeded: 'Triage Nurse',
      requiredSkill: 'medical',
      maxVolunteers: 5,
    });

    // Shift 2 (Overlapping): 10:00 to 14:00
    shift2Overlapping = await Shift.create({
      campId: camp._id,
      date: new Date('2026-08-10T00:00:00Z'),
      timeRange: {
        start: new Date('2026-08-10T10:00:00Z'),
        end: new Date('2026-08-10T14:00:00Z'),
      },
      roleNeeded: 'Emergency Doctor',
      requiredSkill: 'medical',
      maxVolunteers: 5,
    });
  });

  it('should reject assigning a volunteer to an overlapping shift (Double-booking check)', async () => {
    // 1. Assign volunteer to Shift 1 (08:00 - 12:00)
    const res1 = await request(app)
      .post(`/api/volunteers/shifts/${shift1._id}/assign`)
      .set('Cookie', [`token=${authToken}`])
      .send({ volunteerId: testVolunteer._id });

    expect(res1.status).toBe(201);

    // 2. Try assigning volunteer to Shift 2 (10:00 - 14:00), which overlaps with Shift 1!
    const res2 = await request(app)
      .post(`/api/volunteers/shifts/${shift2Overlapping._id}/assign`)
      .set('Cookie', [`token=${authToken}`])
      .send({ volunteerId: testVolunteer._id });

    // Must be rejected with HTTP 400
    expect(res2.status).toBe(400);
    expect(res2.body.error).toMatch(/DOUBLE-BOOKING CONFLICT/i);
  });
});
