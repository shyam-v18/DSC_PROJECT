// backend/routes/authRoutes.js
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';

import {
  register,
  login,
  me,
  logout,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
});

router.post(
  '/register',
  authLimiter,
  body('email').isEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  body('email').isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
  validate,
  login
);

router.get('/me', authenticate, me);
router.post('/logout', logout);

export default router;