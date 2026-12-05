// backend/controllers/bookingController.js
import Show from '../models/Show.js';
import ShowSeat from '../models/ShowSeat.js';
import Booking from '../models/Booking.js';
import { isEligible } from '../utils/eligibility.js';
import { generateBookingId } from '../utils/bookingId.js';

const todayISO = () => new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------------
   POST /api/bookings
   Body: { showId, seatId }
   Atomic, idempotent-safe, no double-booking possible.
--------------------------------------------------------------------- */
export const createBooking = async (req, res) => {
  const { showId, seatId } = req.body;

  if (!showId || !seatId) {
    return res.status(400).json({ message: 'showId and seatId are required' });
  }

  // 1. Load show with movie
  const show = await Show.findById(showId).populate('movieId', 'title posterUrl');
  if (!show) return res.status(404).json({ message: 'Show not found' });

  // 2. Must be published
  if (!show.published) {
    return res.status(403).json({ message: 'This show is not yet available' });
  }

  // 3. Not in the past
  if (show.date < todayISO()) {
    return res
      .status(400)
      .json({ message: 'This show is no longer available for booking' });
  }

  // 4. Eligibility (server authoritative)
  if (!isEligible(req.user, show)) {
    return res
      .status(403)
      .json({ message: 'You are not eligible for this show' });
  }

  // 5. Seat exists for this show
  const seat = await ShowSeat.findOne({ _id: seatId, showId });
  if (!seat) return res.status(404).json({ message: 'Seat not found' });

  // 6. Fast, friendly pre-checks (the atomic flip below is the real guard)
  if (seat.state === 'BLOCKED') {
    return res
      .status(409)
      .json({ message: 'This seat is currently unavailable' });
  }
  if (seat.state === 'RESERVED') {
    return res
      .status(409)
      .json({ message: 'This seat is reserved and cannot be booked' });
  }
  if (seat.state === 'BOOKED') {
    return res
      .status(409)
      .json({ message: 'This seat is already booked. Please select another seat.' });
  }

  // 7. Pre-generate the booking ID (no DB round-trip needed)
  const bookingId = generateBookingId();

  // 8. ATOMIC FLIP — this is the real double-booking guard.
  //    Exactly one request will get the doc back; all others get null.
  const flipped = await ShowSeat.findOneAndUpdate(
    { _id: seat._id, showId, state: 'AVAILABLE' },
    {
      $set: {
        state: 'BOOKED',
        bookedBy: req.user._id,
        bookingId,
      },
    },
    { new: true }
  );
  if (!flipped) {
    return res.status(409).json({
      message:
        'Seat is no longer available. Please select another seat.',
    });
  }

  // 9. Create the booking — with snapshot
  try {
    const booking = await Booking.create({
      bookingId,
      showId: show._id,
      userId: req.user._id,
      seatId: seat._id,
      seatNumber: seat.seatNumber,
      status: 'CONFIRMED',
      bookedAt: new Date(),
      snapshot: {
        movieTitle: show.movieId?.title || 'Movie',
        posterUrl: show.movieId?.posterUrl || '',
        date: show.date,
        startTime: show.startTime,
        endTime: show.endTime,
        userName: req.user.name,
        userEmail: req.user.email,
        userBranch: req.user.branch,
        userGender: req.user.gender,
        userRole: req.user.role,
      },
    });

    return res.status(201).json({ booking: booking.toPublicJSON() });
  } catch (err) {
    // Compensating rollback: flip the seat back to AVAILABLE only if it's
    // still held by us. Filter prevents accidentally releasing a seat that
    // somehow already moved to another user.
    await ShowSeat.findOneAndUpdate(
      {
        _id: seat._id,
        showId,
        state: 'BOOKED',
        bookedBy: req.user._id,
        bookingId,
      },
      { $set: { state: 'AVAILABLE', bookedBy: null, bookingId: null } }
    );

    if (err.code === 11000) {
      // Should not normally happen because the flip is atomic, but if it
      // does it means the Booking unique index caught a rogue duplicate.
      return res
        .status(409)
        .json({ message: 'This seat was booked a moment ago. Try another seat.' });
    }
    console.error('Booking create error:', err);
    return res.status(500).json({ message: 'Booking failed. Please retry.' });
  }
};

/* ---------------------------------------------------------------------
   GET /api/bookings/my
--------------------------------------------------------------------- */
export const listMyBookings = async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id })
    .sort({ bookedAt: -1 })
    .limit(200);
  return res.json({ bookings: bookings.map((b) => b.toPublicJSON()) });
};

/* ---------------------------------------------------------------------
   GET /api/bookings/:id
   - owner, or admin
--------------------------------------------------------------------- */
export const getBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const isOwner = booking.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not allowed' });
  }
  return res.json({ booking: booking.toPublicJSON() });
};

/* ---------------------------------------------------------------------
   DELETE /api/bookings/:id
   - owner can cancel their own booking (releases the seat)
   - admin can cancel any booking (releases the seat)
--------------------------------------------------------------------- */
export const cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const isOwner = booking.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Not allowed' });
  }

  if (booking.status !== 'CONFIRMED') {
    return res.status(400).json({ message: 'Booking is not active' });
  }

  // Release the seat if it is still tied to this booking
  await ShowSeat.findOneAndUpdate(
    {
      _id: booking.seatId,
      showId: booking.showId,
      bookingId: booking.bookingId,
      state: 'BOOKED',
    },
    { $set: { state: 'AVAILABLE', bookedBy: null, bookingId: null } }
  );

  booking.status = 'CANCELLED';
  booking.cancelledAt = new Date();
  await booking.save();

  return res.json({ booking: booking.toPublicJSON() });
};