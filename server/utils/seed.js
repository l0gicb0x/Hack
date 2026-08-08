import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

import User from '../models/User.js';
import Campaign from '../models/Campaign.js';
import Camp from '../models/Camp.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryLog from '../models/InventoryLog.js';
import Dispatch from '../models/Dispatch.js';
import Volunteer from '../models/Volunteer.js';
import Shift from '../models/Shift.js';
import ShiftAssignment from '../models/ShiftAssignment.js';
import Donation from '../models/Donation.js';
import Donor from '../models/Donor.js';
import Notification from '../models/Notification.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ngo_relief_db';

const seedFullDatabase = async () => {
  try {
    console.log('[Seed] Connecting to MongoDB Atlas...');
    await mongoose.connect(mongoURI);
    console.log('[Seed] Connected successfully.');

    console.log('[Seed] Clearing all existing collections...');
    await User.deleteMany({});
    await Campaign.deleteMany({});
    await Camp.deleteMany({});
    await InventoryItem.deleteMany({});
    await InventoryLog.deleteMany({});
    await Dispatch.deleteMany({});
    await Volunteer.deleteMany({});
    await Shift.deleteMany({});
    await ShiftAssignment.deleteMany({});
    await Donation.deleteMany({});
    await Donor.deleteMany({});
    await Notification.deleteMany({});
    console.log('[Seed] Cleared database.');

    // 1. Create Users
    console.log('[Seed] Seeding Users...');
    const salt = await bcrypt.genSalt(10);
    const commonHash = await bcrypt.hash('password123', salt);

    const adminUser = await User.create({
      name: 'Sarah Admin',
      email: 'admin@ngo.org',
      passwordHash: commonHash,
      role: 'admin',
      phone: '+1 (555) 019-2831',
    });

    const coordUser = await User.create({
      name: 'Carlos Coordinator',
      email: 'coordinator@ngo.org',
      passwordHash: commonHash,
      role: 'coordinator',
      phone: '+1 (555) 014-9921',
    });

    const volUser = await User.create({
      name: 'Elena Volunteer',
      email: 'volunteer@ngo.org',
      passwordHash: commonHash,
      role: 'volunteer',
      phone: '+1 (555) 017-3342',
    });

    const donorUser = await User.create({
      name: 'David Donor',
      email: 'donor@ngo.org',
      passwordHash: commonHash,
      role: 'donor',
      phone: '+1 (555) 012-7711',
    });

    // 2. Create Campaigns
    console.log('[Seed] Seeding Campaigns...');
    const campaign1 = await Campaign.create({
      name: 'Northern Flood Relief 2026',
      location: { address: 'Northern Valley River Basin', lat: 34.05, lng: -118.25 },
      description: 'Emergency response for severe river flooding across 4 districts.',
      status: 'active',
      startDate: new Date('2026-08-01T00:00:00Z'),
      endDate: new Date('2026-09-15T00:00:00Z'),
      createdBy: adminUser._id,
    });

    const campaign2 = await Campaign.create({
      name: 'Coastal Storm Recovery Phase 1',
      location: { address: 'Bay Area Coastal Belt', lat: 37.77, lng: -122.41 },
      description: 'Immediate shelter & water supply distribution for coastal storm victims.',
      status: 'active',
      startDate: new Date('2026-08-03T00:00:00Z'),
      endDate: new Date('2026-10-01T00:00:00Z'),
      createdBy: coordUser._id,
    });

    // 3. Create Relief Camps
    console.log('[Seed] Seeding Relief Camps...');
    const camp1 = await Camp.create({
      name: 'Northern Hope Relief Camp #1',
      campaignId: campaign1._id,
      location: { address: 'Valley High School Grounds', lat: 34.12, lng: -118.30 },
      capacity: 500,
      currentPopulation: 460,
      contactPerson: { name: 'Dr. Robert Chen', phone: '+1 (555) 234-5678' },
      status: 'active',
      needs: [
        { category: 'medicine', severity: 'red' },
        { category: 'water', severity: 'red' },
        { category: 'food', severity: 'yellow' },
      ],
      priorityScore: 8,
      highestSeverity: 'red',
    });

    const camp2 = await Camp.create({
      name: 'Bay Area Temporary Shelter',
      campaignId: campaign2._id,
      location: { address: 'Community Center Gym B', lat: 37.78, lng: -122.40 },
      capacity: 300,
      currentPopulation: 180,
      contactPerson: { name: 'Maria Santos', phone: '+1 (555) 876-5432' },
      status: 'active',
      needs: [
        { category: 'blankets', severity: 'yellow' },
        { category: 'food', severity: 'yellow' },
      ],
      priorityScore: 4,
      highestSeverity: 'yellow',
    });

    // 4. Create Inventory Items & Audit Logs
    console.log('[Seed] Seeding Inventory Items & Audit Logs...');
    const item1 = await InventoryItem.create({
      name: 'Emergency Water Rations (5L)',
      category: 'water',
      quantity: 3200,
      unit: 'Liters',
      condition: 'new',
      storageLocation: 'Central Depot A - Bay 12',
      minThreshold: 500,
      expiryDate: new Date('2027-01-15'),
    });

    const item2 = await InventoryItem.create({
      name: 'Insulin Vials (100IU)',
      category: 'medical',
      quantity: 15,
      unit: 'Vials',
      condition: 'new',
      storageLocation: 'Cold Storage Room 2',
      minThreshold: 50,
      expiryDate: new Date('2026-08-20'),
    });

    const item3 = await InventoryItem.create({
      name: 'High-Calorie Protein Bars',
      category: 'food',
      quantity: 1450,
      unit: 'Boxes',
      condition: 'good',
      storageLocation: 'Depot B - Rack 4',
      minThreshold: 200,
      expiryDate: new Date('2027-06-30'),
    });

    await InventoryLog.create({
      inventoryItemId: item1._id,
      change: 3200,
      reason: 'Initial stock intake from UN World Food Program donation',
      actorId: adminUser._id,
    });

    await InventoryLog.create({
      inventoryItemId: item2._id,
      change: 15,
      reason: 'Emergency medical intake',
      actorId: coordUser._id,
    });

    // 5. Create Dispatches
    console.log('[Seed] Seeding Aid Dispatches...');
    const dispatch1 = await Dispatch.create({
      dispatchCode: 'DISP-8901',
      campId: camp1._id,
      items: [
        { inventoryItemId: item1._id, quantity: 200 },
        { inventoryItemId: item3._id, quantity: 100 },
      ],
      status: 'in_transit',
      stageTimestamps: {
        reservedAt: new Date('2026-08-07T06:00:00Z'),
        packedAt: new Date('2026-08-07T07:15:00Z'),
        inTransitAt: new Date('2026-08-07T08:30:00Z'),
      },
      notes: 'Urgent medical and water shipment',
      createdBy: coordUser._id,
    });

    // 6. Create Volunteers & Shifts
    console.log('[Seed] Seeding Volunteers & Shift Assignments...');
    const volunteerProfile = await Volunteer.create({
      userId: volUser._id,
      skills: ['medical', 'logistics'],
      availability: true,
      transport: true,
      experience: 'Advanced EMT Specialist',
    });

    const shift1 = await Shift.create({
      campId: camp1._id,
      date: new Date('2026-08-08T00:00:00Z'),
      timeRange: {
        start: new Date('2026-08-08T08:00:00Z'),
        end: new Date('2026-08-08T16:00:00Z'),
      },
      roleNeeded: 'Triage Medical Specialist',
      requiredSkill: 'medical',
      maxVolunteers: 3,
    });

    await ShiftAssignment.create({
      shiftId: shift1._id,
      volunteerId: volunteerProfile._id,
      status: 'assigned',
    });

    // 7. Create Donors & Donations
    console.log('[Seed] Seeding Donors & Donations...');
    const donorProfile = await Donor.create({
      name: 'David Donor',
      email: 'donor@ngo.org',
      phone: '+1 (555) 012-7711',
      anonymous: false,
    });

    await Donation.create({
      donorId: donorProfile._id,
      type: 'money',
      amount: 5000,
      campaignId: campaign1._id,
      dispatchId: dispatch1._id,
    });

    // 8. Create Notifications
    console.log('[Seed] Seeding Notifications...');
    await Notification.create({
      type: 'low_inventory',
      message: 'CRITICAL LOW STOCK: Insulin Vials (15 Vials) is below threshold of 50.',
      recipientRole: 'coordinator',
      relatedId: item2._id,
      read: false,
    });

    await Notification.create({
      type: 'camp_emergency',
      message: 'HIGH URGENCY ALERT: Northern Hope Relief Camp #1 reported critical red-level emergency needs.',
      recipientRole: 'coordinator',
      campId: camp1._id,
      relatedId: camp1._id,
      read: false,
    });

    console.log('\n======================================================');
    console.log('✅ [Seed Complete] FULL DATABASE POPULATED SUCCESSFULLY!');
    console.log('======================================================');
    console.log('Collections Seeded:');
    console.log(' - Users (Admin, Coordinator, Volunteer, Donor)');
    console.log(' - Campaigns (Northern Flood Relief, Coastal Storm Recovery)');
    console.log(' - Relief Camps (Northern Hope Camp, Bay Area Shelter)');
    console.log(' - Inventory Items & Audit Logs (Water, Insulin, Protein Bars)');
    console.log(' - Dispatches (DISP-8901 in transit)');
    console.log(' - Volunteers & Shifts (Medical Triage Shift & Assignments)');
    console.log(' - Donors & Donations ($5,000 Impact Traced)');
    console.log(' - Notifications (Low stock & Emergency Alerts)');
    console.log('======================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ [Seed Error]:', error);
    process.exit(1);
  }
};

seedFullDatabase();
