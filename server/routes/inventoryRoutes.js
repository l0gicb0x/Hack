import express from 'express';
import { body } from 'express-validator';
import {
  getInventoryItems,
  getInventoryItemById,
  createInventoryItem,
  updateInventoryStock,
  getInventoryLogs,
} from '../controllers/inventoryController.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

const itemValidationRules = [
  body('name').trim().notEmpty().withMessage('Inventory item name is required'),
  body('category')
    .isIn(['food', 'medical', 'water', 'clothes', 'shelter'])
    .withMessage('Valid category is required (food, medical, water, clothes, shelter)'),
  body('unit').trim().notEmpty().withMessage('Unit of measurement is required'),
  body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
  body('minThreshold').optional().isInt({ min: 0 }).withMessage('Minimum threshold must be a non-negative integer'),
];

router.get('/', verifyToken, getInventoryItems);
router.get('/:id', verifyToken, getInventoryItemById);
router.get('/:id/logs', verifyToken, getInventoryLogs);

router.post(
  '/',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  itemValidationRules,
  handleValidationErrors,
  createInventoryItem
);

router.patch(
  '/:id/stock',
  verifyToken,
  authorizeRoles('admin', 'coordinator', 'volunteer'),
  [
    body('change').isNumeric().withMessage('Valid numerical change value is required'),
    body('reason').trim().notEmpty().withMessage('Reason for inventory update is required for audit trail'),
  ],
  handleValidationErrors,
  updateInventoryStock
);

export default router;
