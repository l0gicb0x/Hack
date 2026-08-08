import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import User from '../models/User.js';
import InventoryItem from '../models/InventoryItem.js';
import Camp from '../models/Camp.js';
import Campaign from '../models/Campaign.js';
import dispatchRoutes from '../routes/dispatchRoutes.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/dispatches', dispatchRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';

describe('Phase 7 — Concurrent Stock Allocation Unit & Integration Tests', () => {
  let authToken;
  let testCamp;
  let testItem;

  beforeEach(async () => {
    const user = await User.create({
      name: 'Coord User',
      email: `coord-${Date.now()}@test.org`,
      passwordHash: 'hashed',
      role: 'coordinator',
    });

    authToken = jwt.sign(
      { id: user._id, role: 'coordinator' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const campaign = await Campaign.create({
      name: 'Test Flood Relief',
      location: { address: 'Test Location', lat: 0, lng: 0 },
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000),
      createdBy: user._id,
    });

    testCamp = await Camp.create({
      name: 'Alpha Test Camp',
      campaignId: campaign._id,
      capacity: 500,
      currentPopulation: 100,
    });

    // Create item with exactly 10 units in stock
    testItem = await InventoryItem.create({
      name: 'Emergency Medical Kit',
      category: 'medical',
      quantity: 10,
      unit: 'Kits',
      minThreshold: 2,
    });
  });

  it('should prevent negative inventory under concurrent dispatch requests (Atomic conditional update)', async () => {
    // Two simultaneous requests asking for 10 units each on an item that only has 10 units
    const request1 = request(app)
      .post('/api/dispatches')
      .set('Cookie', [`token=${authToken}`])
      .send({
        campId: testCamp._id,
        items: [{ inventoryItemId: testItem._id, quantity: 10 }],
      });

    const request2 = request(app)
      .post('/api/dispatches')
      .set('Cookie', [`token=${authToken}`])
      .send({
        campId: testCamp._id,
        items: [{ inventoryItemId: testItem._id, quantity: 10 }],
      });

    const [res1, res2] = await Promise.all([request1, request2]);

    const statuses = [res1.status, res2.status].sort();

    // Exactly ONE request succeeds (201) and ONE request is rejected (400)
    expect(statuses).toEqual([201, 400]);

    // Check final quantity in DB is exactly 0 and NEVER negative
    const updatedItem = await InventoryItem.findById(testItem._id);
    expect(updatedItem.quantity).toBe(0);
  });
});
