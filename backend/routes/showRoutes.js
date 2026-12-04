// backend/routes/showRoutes.js
import { Router } from 'express';
import { body } from 'express-validator';
import {
  createShow,
  listShows,
  listMine,
  getShow,
  updateShow,
  publishShow,
  deleteShow,
} from '../controllers/showController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const createRules = [
  body('movieId').isMongoId().withMessage('Valid movieId required'),
  body('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be YYYY-MM-DD'),
  body('startTime')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('startTime must be HH:mm'),
  body('endTime')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('endTime must be HH:mm'),
  body('allowedGenders')
    .optional()
    .isArray()
    .withMessage('allowedGenders must be an array'),
  body('allowedGenders.*')
    .optional()
    .isIn(['MALE', 'FEMALE'])
    .withMessage('allowedGenders values must be MALE or FEMALE'),
  body('allowedBranches')
    .optional()
    .isArray()
    .withMessage('allowedBranches must be an array'),
  body('teacherAllowed').optional().isBoolean(),
  body('published').optional().isBoolean(),
];

// public-ish (auth required — no unauth access to shows)
router.get('/mine', authenticate, listMine);

// admin
router.get('/', authenticate, requireAdmin, listShows);
router.post('/', authenticate, requireAdmin, createRules, validate, createShow);
router.put('/:id', authenticate, requireAdmin, updateShow);
router.patch('/:id/publish', authenticate, requireAdmin, publishShow);
router.delete('/:id', authenticate, requireAdmin, deleteShow);

// any logged-in user — eligibility enforced in controller
router.get('/:id', authenticate, getShow);

export default router;