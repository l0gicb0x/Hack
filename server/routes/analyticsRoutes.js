import express from 'express';
import { getAnalyticsOverview, exportAnalyticsCSV } from '../controllers/analyticsController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/overview', verifyToken, getAnalyticsOverview);
router.get('/export', verifyToken, exportAnalyticsCSV);

export default router;
