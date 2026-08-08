import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';

const app = express();
app.use(express.json());
app.use(cookieParser());

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';

app.post(
  '/api/admin-only-action',
  verifyToken,
  authorizeRoles(['admin', 'coordinator']),
  (req, res) => {
    return res.status(200).json({ message: 'Authorized access granted' });
  }
);

describe('Role Authorization Middleware Unit Tests', () => {
  it('should return 403 Forbidden when a volunteer attempts to access admin/coordinator route', async () => {
    const volUser = await User.create({
      name: 'Test Volunteer',
      email: 'vol@test.org',
      passwordHash: 'hashed',
      role: 'volunteer',
    });

    const volunteerToken = jwt.sign(
      { id: volUser._id, role: 'volunteer' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/admin-only-action')
      .set('Cookie', [`token=${volunteerToken}`]);

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/Access denied/i);
  });

  it('should return 403 Forbidden when a donor attempts to access admin/coordinator route', async () => {
    const donorUser = await User.create({
      name: 'Test Donor',
      email: 'donor@test.org',
      passwordHash: 'hashed',
      role: 'donor',
    });

    const donorToken = jwt.sign(
      { id: donorUser._id, role: 'donor' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/admin-only-action')
      .set('Cookie', [`token=${donorToken}`]);

    expect(res.status).toBe(403);
  });

  it('should return 200 OK when a coordinator accesses the protected route', async () => {
    const coordUser = await User.create({
      name: 'Test Coordinator',
      email: 'coord@test.org',
      passwordHash: 'hashed',
      role: 'coordinator',
    });

    const coordToken = jwt.sign(
      { id: coordUser._id, role: 'coordinator' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/admin-only-action')
      .set('Cookie', [`token=${coordToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Authorized access granted');
  });
});
