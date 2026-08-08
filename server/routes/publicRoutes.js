import express from 'express';
import { getPublicDonations, downloadReceipt } from '../controllers/donationController.js';

const router = express.Router();

// Public unauthenticated routes for donors and transparency reporting
router.get('/donations', getPublicDonations);
router.get('/donations/:id/receipt', downloadReceipt);

export default router;
