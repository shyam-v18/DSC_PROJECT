// backend/routes/movieRoutes.js
import { Router } from 'express';
import { body } from 'express-validator';
import {
  getActiveMovie,
  listMovies,
  createMovie,
  updateMovie,
  deleteMovie,
} from '../controllers/movieController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// public — landing page
router.get('/active', getActiveMovie);

// admin only
router.get('/', authenticate, requireAdmin, listMovies);

router.post(
  '/',
  authenticate,
  requireAdmin,
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('posterUrl')
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('A valid poster URL (with http/https) is required'),
  body('trailerUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('Trailer URL must be a valid URL'),
  body('description').optional().isString(),
  validate,
  createMovie
);

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty'),
  body('posterUrl')
    .optional()
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('A valid poster URL (with http/https) is required'),
  body('trailerUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('Trailer URL must be a valid URL'),
  validate,
  updateMovie
);

router.delete('/:id', authenticate, requireAdmin, deleteMovie);

export default router;