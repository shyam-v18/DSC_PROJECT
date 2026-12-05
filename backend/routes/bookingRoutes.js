// backend/routes/bookingRoutes.js
import { Router } from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  listMyBookings,
  getBooking,
  cancelBooking,
} from '../controllers/bookingController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  body('showId').isMongoId().withMessage('Valid showId required'),
  body('seatId').isMongoId().withMessage('Valid seatId required'),
  validate,
  createBooking
);

router.get('/my', listMyBookings);
router.get('/:id', getBooking);
router.delete('/:id', cancelBooking);

export default router;