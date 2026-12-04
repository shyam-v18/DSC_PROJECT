// backend/routes/seatRoutes.js
import { Router } from 'express';
import {
  listSeats,
  blockSeat,
  unblockSeat,
  reserveSeat,
} from '../controllers/seatController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';

const router = Router({ mergeParams: true });

// any authenticated, eligible user — controller enforces eligibility
router.get('/', authenticate, listSeats);

// admin only
router.patch('/:seatId/block', authenticate, requireAdmin, blockSeat);
router.patch('/:seatId/unblock', authenticate, requireAdmin, unblockSeat);
router.patch('/:seatId/reserve', authenticate, requireAdmin, reserveSeat);

export default router;