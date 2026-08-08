import express from 'express';
import { body } from 'express-validator';
import {
  getDispatches,
  getDispatchById,
  createDispatch,
  updateDispatchStatus,
} from '../controllers/dispatchController.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

router.get('/', verifyToken, getDispatches);
router.get('/:id', verifyToken, getDispatchById);

router.post(
  '/',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  [
    body('campId').notEmpty().withMessage('Destination relief camp reference is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item must be included in dispatch manifest'),
  ],
  handleValidationErrors,
  createDispatch
);

router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('admin', 'coordinator', 'volunteer'),
  [
    body('status')
      .isIn(['reserved', 'packed', 'in_transit', 'delivered', 'cancelled'])
      .withMessage('Status must be reserved, packed, in_transit, delivered, or cancelled'),
  ],
  handleValidationErrors,
  updateDispatchStatus
);

export default router;
