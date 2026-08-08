import express from 'express';
import { body } from 'express-validator';
import { getDonations, createDonation } from '../controllers/donationController.js';
import { verifyToken } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

router.get('/', verifyToken, getDonations);

router.post(
  '/',
  [
    body('campaignId').notEmpty().withMessage('Campaign reference is required'),
    body('type').isIn(['money', 'goods']).withMessage('Donation type must be money or goods'),
  ],
  handleValidationErrors,
  createDonation
);

export default router;
