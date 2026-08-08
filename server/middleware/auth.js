import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

export const verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
    const decoded = jwt.verify(token, JWT_SECRET);

    // Attach basic decoded user payload to request
    req.user = {
      _id: decoded.id,
      id: decoded.id,
      role: decoded.role,
      name: decoded.name || 'Portal User',
      email: decoded.email || '',
    };

    // If MongoDB is connected and ID is a valid ObjectId, fetch full user record
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(decoded.id)) {
      try {
        const dbUser = await User.findById(decoded.id).select('-passwordHash');
        if (dbUser) {
          req.user = dbUser;
        }
      } catch (err) {
        // Fallback to decoded JWT payload if DB query fails
      }
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
};
