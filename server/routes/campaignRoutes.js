import express from 'express';
import { body } from 'express-validator';
import {
  getCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  deleteCampaign,
} from '../controllers/campaignController.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

const campaignValidationRules = [
  body('name').trim().notEmpty().withMessage('Campaign name is required'),
  body('location.address').trim().notEmpty().withMessage('Campaign location address is required'),
  body('startDate').isISO8601().withMessage('Start date must be a valid ISO date'),
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid ISO date')
    .custom((endDate, { req }) => {
      if (req.body.startDate && new Date(endDate) < new Date(req.body.startDate)) {
        throw new Error('End date must be on or after start date');
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['active', 'closed'])
    .withMessage('Status must be either active or closed'),
];

// Public/Authenticated list and detail view
router.get('/', verifyToken, getCampaigns);
router.get('/:id', verifyToken, getCampaignById);

// Restricted write routes (admin & coordinator)
router.post(
  '/',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  campaignValidationRules,
  handleValidationErrors,
  createCampaign
);

router.put(
  '/:id',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  campaignValidationRules,
  handleValidationErrors,
  updateCampaign
);

router.delete(
  '/:id',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  deleteCampaign
);

export default router;
