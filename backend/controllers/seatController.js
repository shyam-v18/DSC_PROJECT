
// backend/controllers/seatController.js

import Show from '../models/Show.js';
import ShowSeat from '../models/ShowSeat.js';
import User from '../models/User.js';

import { isEligible } from '../utils/eligibility.js';

import {
  ensureSeatsForShow,
  getSeatsForShow,
} from '../services/seatService.js';

const populateBookedBy = async (seats) => {
  const ids = seats
    .filter((s) => s.bookedBy)
    .map((s) => s.bookedBy);

  if (ids.length === 0) return {};

  const users = await User.find({
    _id: { $in: ids },
  }).select('name branch');

  const map = {};

  for (const u of users) {
    map[u._id.toString()] = u;
  }

  return map;
};

/* ---------------------------------------------------------------------
   GET /api/shows/:showId/seats
   - any authenticated, eligible user
   - students/teachers see seatNumber, row, column, state
   - admin additionally sees bookedBy { name, branch } and bookingId
--------------------------------------------------------------------- */

export const listSeats = async (req, res) => {
  const show = await Show.findById(req.params.showId).populate(
    'movieId',
    'title posterUrl'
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

  // Lazy initialization for legacy shows
  await ensureSeatsForShow(show._id);

  const seats = await getSeatsForShow(show._id);

  const userMap =
    req.user.role === 'ADMIN'
      ? await populateBookedBy(seats)
      : {};

  const stats = {
    total: seats.length,
    available: 0,
    booked: 0,
    blocked: 0,
    reserved: 0,
  };

  const payload = seats.map((s) => {
    stats[s.state.toLowerCase()]++;

    const base = s.toPublicJSON();

    // Admin-only booking information
    if (req.user.role === 'ADMIN') {
      if (s.bookedBy) {
        const u = userMap[s.bookedBy.toString()];

        base.bookedBy = u
          ? {
              name: u.name,
              branch: u.branch,
            }
          : null;
      }

      base.bookingId = s.bookingId
        ? String(s.bookingId)
        : null;
    }

    return base;
  });

  return res.json({
    seatConfiguration: show.seatConfiguration,
    seats: payload,
    stats,
  });
};

/* ---------------------------------------------------------------------
   PATCH /api/shows/:showId/seats/:seatId/block (admin)
--------------------------------------------------------------------- */

export const blockSeat = async (req, res) => {
  const seat = await ShowSeat.findOne({
    _id: req.params.seatId,
    showId: req.params.showId,
  });

  if (!seat) {
    return res.status(404).json({
      message: 'Seat not found',
    });
  }

  if (seat.state === 'BOOKED') {
    return res.status(400).json({
      message: 'Cannot block a seat that is already booked',
    });
  }

  seat.state = 'BLOCKED';

  await seat.save();

  return res.json({
    seat: seat.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   PATCH /api/shows/:showId/seats/:seatId/unblock (admin)
   Frees both BLOCKED and RESERVED seats.
--------------------------------------------------------------------- */

export const unblockSeat = async (req, res) => {
  const seat = await ShowSeat.findOne({
    _id: req.params.seatId,
    showId: req.params.showId,
  });

  if (!seat) {
    return res.status(404).json({
      message: 'Seat not found',
    });
  }

  if (seat.state === 'BOOKED') {
    return res.status(400).json({
      message: 'Booked seats must be released by cancelling the booking',
    });
  }

  if (seat.state === 'AVAILABLE') {
    return res.json({
      seat: seat.toPublicJSON(),
    });
  }

  seat.state = 'AVAILABLE';

  await seat.save();

  return res.json({
    seat: seat.toPublicJSON(),
  });
};

/* ---------------------------------------------------------------------
   PATCH /api/shows/:showId/seats/:seatId/reserve (admin)
   Marks a seat as RESERVED for special purposes (§22).
--------------------------------------------------------------------- */

export const reserveSeat = async (req, res) => {
  const seat = await ShowSeat.findOne({
    _id: req.params.seatId,
    showId: req.params.showId,
  });

  if (!seat) {
    return res.status(404).json({
      message: 'Seat not found',
    });
  }

  if (seat.state === 'BOOKED') {
    return res.status(400).json({
      message: 'Cannot reserve a booked seat',
    });
  }

  seat.state = 'RESERVED';

  await seat.save();

  return res.json({
    seat: seat.toPublicJSON(),
  });
};
