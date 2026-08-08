import express from 'express';
import { body } from 'express-validator';
import {
  getVolunteers,
  getShifts,
  createShift,
  assignVolunteerToShift,
  updateAssignmentCheckIn,
} from '../controllers/volunteerController.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = express.Router();

router.get('/', verifyToken, getVolunteers);
router.get('/shifts', verifyToken, getShifts);

router.post(
  '/shifts',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  [
    body('campId').notEmpty().withMessage('Relief camp reference is required'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('startTime').notEmpty().withMessage('Start time is required'),
    body('endTime').notEmpty().withMessage('End time is required'),
    body('roleNeeded').trim().notEmpty().withMessage('Role description is required'),
  ],
  handleValidationErrors,
  createShift
);

router.post(
  '/shifts/:id/assign',
  verifyToken,
  authorizeRoles('admin', 'coordinator'),
  [body('volunteerId').notEmpty().withMessage('Volunteer ID is required')],
  handleValidationErrors,
  assignVolunteerToShift
);

router.patch(
  '/assignments/:id/checkin',
  verifyToken,
  authorizeRoles('admin', 'coordinator', 'volunteer'),
  updateAssignmentCheckIn
);

export default router;
