import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import { VALID_SEAT_SET, sortSeatIds } from "../config/seatLayout.js";

/* ---- Per-role TOTAL seat limits across all bookings ---- */
const MAX_SEATS_BY_ROLE = {
  student: 1,
  teacher: 4,
};

export const createBooking = async (req, res) => {
  try {
    const { showId, seats } = req.body;

    if (!showId || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ message: "Show and seats are required" });
    }

    const role = req.user?.role;
    const maxSeats = MAX_SEATS_BY_ROLE[role] ?? 1;

    /* ---- NEW: check TOTAL seats the user already has across ALL bookings ---- */
    const existingBookings = await Booking.find({ user: req.user.id });
    const existingTotal = existingBookings.reduce(
      (sum, b) => sum + b.seats.length,
      0
    );

    if (existingTotal + seats.length > maxSeats) {
      return res.status(400).json({
        message:
          `As a ${role}, you can book at most ${maxSeats} seat${
            maxSeats > 1 ? "s" : ""
          } total. You already have ${existingTotal} booked — cancel your existing booking first.`,
        currentTotal: existingTotal,
        limit: maxSeats,
      });
    }

    const invalid = seats.filter((s) => !VALID_SEAT_SET.has(s));
    if (invalid.length > 0) {
      return res
        .status(400)
        .json({ message: `Invalid seat IDs: ${invalid.join(", ")}` });
    }

    const sortedSeats = sortSeatIds(seats);

    // Atomic: only reserve if NONE of the seats are already taken
    const show = await Show.findOneAndUpdate(
      { _id: showId, reservedSeats: { $nin: sortedSeats } },
      { $push: { reservedSeats: { $each: sortedSeats } } },
      { new: true }
    );

    if (!show) {
      return res.status(400).json({
        message: "Some seats are already reserved. Please refresh and try again.",
      });
    }

    const booking = await Booking.create({
      user: req.user.id,
      show: showId,
      seats: sortedSeats,
    });

    const populated = await booking.populate({
      path: "show",
      populate: { path: "movie", select: "title posterUrl" },
    });

    res.status(201).json({ message: "Booking confirmed", booking: populated });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate({
        path: "show",
        populate: { path: "movie", select: "title posterUrl" },
      })
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (booking.user.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }

    const show = await Show.findById(booking.show);
    if (show) {
      show.reservedSeats = show.reservedSeats.filter(
        (s) => !booking.seats.includes(s)
      );
      await show.save();
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.json({ message: "Booking cancelled" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};