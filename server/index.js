import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import { initSocket } from './socket.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import campaignRoutes from './routes/campaignRoutes.js';
import campRoutes from './routes/campRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import dispatchRoutes from './routes/dispatchRoutes.js';
import volunteerRoutes from './routes/volunteerRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { initScheduledJobs } from './services/cronService.js';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Initialize Socket.IO
initSocket(httpServer);

// CORS configuration - whitelist CLIENT_URL
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, server-to-server)
    // or requests from the whitelisted CLIENT_URL
    if (!origin || origin === CLIENT_URL || origin === 'http://localhost:5173') {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy rejection: Origin ${origin} not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
  app.use(morgan('dev'));
}

// Connect to MongoDB & Start Cron Jobs
connectDB();
initScheduledJobs();

// API Routes
app.use('/api/public', publicRoutes); // Unauthenticated public transparency feed
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/camps', campRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/dispatches', dispatchRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);

// Root & Health Check Endpoint
app.get('/', (req, res) => {
  res.json({ message: 'NGO Emergency Relief Portal API Foundation' });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err.stack || err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// Start Server with Socket.IO support
httpServer.listen(PORT, () => {
  console.log(`[Server] NGO Emergency Relief Server running on port ${PORT}`);
  console.log(`[Server] Allowed CORS origin: ${CLIENT_URL}`);
  console.log(`[Server] Socket.IO listener active`);
});
