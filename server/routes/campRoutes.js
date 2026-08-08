import express from 'express';
import { body } from 'express-validator';
import {
  getCamps,
  getCampById,
  createCamp,
  updateCamp,
  deleteCamp,
} from '../controllers/campController.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

const campValidationRules = [
  body('name').trim().notEmpty().withMessage('Camp name is required'),
  body('campaignId').notEmpty().withMessage('Campaign ID reference is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('currentPopulation').optional().isInt({ min: 0 }).withMessage('Current population cannot be negative'),
];

router.get('/', verifyToken, getCamps);
router.get('/:id', verifyToken, getCampById);

router.post(
  '/',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  campValidationRules,
  handleValidationErrors,
  createCamp
);

router.put(
  '/:id',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  campValidationRules,
  handleValidationErrors,
  updateCamp
);

router.delete(
  '/:id',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  deleteCamp
);

export default router;
