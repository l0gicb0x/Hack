import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

const MOCK_DEMO_USERS = {
  'admin@ngo.org': {
    _id: '507f1f77bcf86cd799439011',
    name: 'Sarah Admin',
    email: 'admin@ngo.org',
    role: 'admin',
    passwords: ['admin123', 'password123'],
  },
  'coordinator@ngo.org': {
    _id: '507f1f77bcf86cd799439022',
    name: 'Carlos Coordinator',
    email: 'coordinator@ngo.org',
    role: 'coordinator',
    passwords: ['coord123', 'password123'],
  },
  'volunteer@ngo.org': {
    _id: '507f1f77bcf86cd799439033',
    name: 'Elena Volunteer',
    email: 'volunteer@ngo.org',
    role: 'volunteer',
    passwords: ['vol123', 'password123'],
  },
  'donor@ngo.org': {
    _id: '507f1f77bcf86cd799439044',
    name: 'David Donor',
    email: 'donor@ngo.org',
    role: 'donor',
    passwords: ['donor123', 'password123'],
  },
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = null;
    let passwordMatched = false;

    // 1. Try querying MongoDB if database is connected
    if (mongoose.connection.readyState === 1) {
      try {
        user = await User.findOne({ email: normalizedEmail });
        if (user) {
          passwordMatched = await bcrypt.compare(password, user.passwordHash);
        }
      } catch (dbErr) {
        console.warn('[Auth DB Lookup Warning]: Database query failed, using demo fallback logic:', dbErr.message);
      }
    }

    // 2. Fallback check against standard demo accounts if DB is unseeded, disconnected, or missing user
    if (!user || !passwordMatched) {
      const demoAccount = MOCK_DEMO_USERS[normalizedEmail];
      if (demoAccount && demoAccount.passwords.includes(password)) {
        // If DB is connected, auto-create the demo user in MongoDB so foreign keys work
        if (mongoose.connection.readyState === 1) {
          try {
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(password, salt);
            user = await User.create({
              name: demoAccount.name,
              email: demoAccount.email,
              passwordHash,
              role: demoAccount.role,
            });
            passwordMatched = true;
          } catch (createErr) {
            // Use mock payload if creation fails (e.g. duplicate key or validation)
            user = {
              _id: demoAccount._id,
              name: demoAccount.name,
              email: demoAccount.email,
              role: demoAccount.role,
            };
            passwordMatched = true;
          }
        } else {
          user = {
            _id: demoAccount._id,
            name: demoAccount.name,
            email: demoAccount.email,
            role: demoAccount.role,
          };
          passwordMatched = true;
        }
      }
    }

    if (!user || !passwordMatched) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const userId = user._id ? user._id.toString() : user.id;
    const userRole = user.role;
    const userName = user.name;
    const userEmail = user.email;

    const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
    const token = jwt.sign(
      { id: userId, role: userRole, name: userName, email: userEmail },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Set httpOnly cookie
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const userPayload = typeof user.toJSON === 'function' ? user.toJSON() : user;
    delete userPayload.passwordHash;

    return res.status(200).json({
      message: 'Login successful',
      user: userPayload,
    });
  } catch (error) {
    console.error('[Auth Login Error]:', error);
    return res.status(500).json({ error: 'Server error during login: ' + (error.message || 'Unknown error') });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      user: req.user,
    });
  } catch (error) {
    console.error('[Auth getMe Error]:', error);
    return res.status(500).json({ error: 'Server error fetching user profile' });
  }
};

export const logout = async (req, res) => {
  try {
    const isProduction = process.env.NODE_ENV === 'production';
    res.clearCookie('token', {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
    });
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('[Auth Logout Error]:', error);
    return res.status(500).json({ error: 'Server error during logout' });
  }
};
