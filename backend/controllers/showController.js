
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import Booking from '../models/Booking.js';

import { isEligible, eligibilityQuery } from '../utils/eligibility.js';
import { ALLOWED_BRANCHES } from '../utils/emailParser.js';

import {
  ensureSeatsForShow,
  deleteSeatsForShow,
} from '../services/seatService.js';

import { normaliseSeatConfig } from '../utils/defaultSeatLayout.js';

const todayISO = () => new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------------
   POST /api/shows (admin)
--------------------------------------------------------------------- */

export const createShow = async (req, res) => {
  const {
    movieId,
    date,
    startTime,
    endTime,
    allowedGenders = [],
    allowedBranches = [],
    teacherAllowed = false,
    published = false,
  } = req.body;

  // Find movie
  const movie = await Movie.findById(movieId);

  if (!movie) {
    return res.status(400).json({
      message: 'Movie not found',
    });
  }

  // Normalize and validate seat configuration
  let seatConfiguration;

  try {
    seatConfiguration = normaliseSeatConfig(
      req.body.seatConfiguration
    );
  } catch (err) {
    return res.status(400).json({
      message: err.message,
    });
  }

  // Validate show timing
  if (startTime >= endTime) {
    return res.status(400).json({
      message: 'End time must be after start time',
    });
  }

  // Validate branches
  const badBranch = allowedBranches.find(
    (b) => !ALLOWED_BRANCHES.includes(String(b).toUpperCase())
  );

  if (badBranch) {
    return res.status(400).json({
      message: `Unknown branch: ${badBranch}`,
    });
  }

  // Create show
  const show = await Show.create({
    movieId,
    date,
    startTime,
    endTime,
    allowedGenders,
    allowedBranches: allowedBranches.map((b) =>
      String(b).toUpperCase()
    ),
    teacherAllowed,
    published,
    createdBy: req.user._id,
    seatConfiguration,
  });

  // Populate movie details
  await show.populate('movieId', 'title posterUrl description');

  // Generate seats for this show
  await ensureSeatsForShow(show._id);

  return res.status(201).json({
    show: show.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   GET /api/shows (admin — all shows, drafts included)
--------------------------------------------------------------------- */

export const listShows = async (_req, res) => {
  const shows = await Show.find()
    .sort({ date: 1, startTime: 1 })
    .populate('movieId', 'title posterUrl description');

  return res.json({
    shows: shows.map((s) => s.toPublicJSON()),
  });
};

/* ---------------------------------------------------------------------
   GET /api/shows/mine (student / teacher — eligible, upcoming, published)
--------------------------------------------------------------------- */

export const listMine = async (req, res) => {
  const filter = {
    published: true,
    date: { $gte: todayISO() },
    ...eligibilityQuery(req.user),
  };

  const shows = await Show.find(filter)
    .sort({ date: 1, startTime: 1 })
    .populate('movieId', 'title posterUrl description');

  return res.json({
    shows: shows.map((s) => s.toPublicJSON()),
  });
};

/* ---------------------------------------------------------------------
   GET /api/shows/:id (any logged-in user — enforces eligibility)
--------------------------------------------------------------------- */

export const getShow = async (req, res) => {
  const show = await Show.findById(req.params.id).populate(
    'movieId',
    'title posterUrl description'
  );

  if (!show) {
    return res.status(404).json({
      message: 'Show not found',
    });
  }

  if (!isEligible(req.user, show)) {
    return res.status(403).json({
      message: 'You are not eligible for this show',
    });
  }

  return res.json({
    show: show.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   PUT /api/shows/:id (admin)
--------------------------------------------------------------------- */

export const updateShow = async (req, res) => {
  const show = await Show.findById(req.params.id);

  if (!show) {
    return res.status(404).json({
      message: 'Show not found',
    });
  }

  // Seat layout cannot be changed after show creation
  if (req.body.seatConfiguration !== undefined) {
    return res.status(400).json({
      message:
        'Seat layout is fixed once a show is created. Delete and recreate the show to change it.',
    });
  }

  const {
    movieId,
    date,
    startTime,
    endTime,
    allowedGenders,
    allowedBranches,
    teacherAllowed,
    published,
  } = req.body;

  // Update movie
  if (movieId !== undefined) {
    const movie = await Movie.findById(movieId);

    if (!movie) {
      return res.status(400).json({
        message: 'Movie not found',
      });
    }

    show.movieId = movieId;
  }

  // Update date and time
  if (date !== undefined) show.date = date;
  if (startTime !== undefined) show.startTime = startTime;
  if (endTime !== undefined) show.endTime = endTime;

  // Validate timing
  if (startTime !== undefined || endTime !== undefined) {
    if (show.startTime >= show.endTime) {
      return res.status(400).json({
        message: 'End time must be after start time',
      });
    }
  }

  // Update eligibility
  if (allowedGenders !== undefined) {
    show.allowedGenders = allowedGenders;
  }

  if (allowedBranches !== undefined) {
    const badBranch = allowedBranches.find(
      (b) => !ALLOWED_BRANCHES.includes(String(b).toUpperCase())
    );

    if (badBranch) {
      return res.status(400).json({
        message: `Unknown branch: ${badBranch}`,
      });
    }

    show.allowedBranches = allowedBranches.map((b) =>
      String(b).toUpperCase()
    );
  }

  if (teacherAllowed !== undefined) {
    show.teacherAllowed = !!teacherAllowed;
  }

  if (published !== undefined) {
    show.published = !!published;
  }

  await show.save();

  await show.populate('movieId', 'title posterUrl description');

  return res.json({
    show: show.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   PATCH /api/shows/:id/publish (admin)
--------------------------------------------------------------------- */

export const publishShow = async (req, res) => {
  const show = await Show.findById(req.params.id);

  if (!show) {
    return res.status(404).json({
      message: 'Show not found',
    });
  }

  show.published = true;

  await show.save();

  await show.populate('movieId', 'title posterUrl description');

  // Phase 8 will insert the Web Push fan-out here.

  return res.json({
    show: show.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   DELETE /api/shows/:id (admin)
--------------------------------------------------------------------- */

export const deleteShow = async (req, res) => {
  const show = await Show.findById(req.params.id);

  if (!show) {
    return res.status(404).json({
      message: 'Show not found',
    });
  }

  // Prevent deletion when active bookings exist
  const activeBookings = await Booking.countDocuments({
    showId: show._id,
    status: 'CONFIRMED',
  });

  if (activeBookings > 0) {
    return res.status(400).json({
      message: `Cannot delete: ${activeBookings} active booking(s) exist. Cancel them first.`,
    });
  }

  // Delete all associated seats first
  await deleteSeatsForShow(show._id);

  // Delete the show
  await show.deleteOne();

  return res.json({
    message: 'Show deleted',
  });
};
