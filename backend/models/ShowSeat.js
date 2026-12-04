// backend/models/ShowSeat.js
import mongoose from 'mongoose';

const showSeatSchema = new mongoose.Schema(
  {
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true,
      index: true,
    },
    seatNumber: { type: String, required: true }, // "A1", "B5"
    row: { type: String, required: true },
    column: { type: Number, required: true },
    state: {
      type: String,
      enum: ['AVAILABLE', 'BOOKED', 'BLOCKED', 'RESERVED'],
      default: 'AVAILABLE',
    },
    // Filled in Phase 6 when a Booking is created — null for blocked/reserved seats
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  },
  { timestamps: true }
);

/* -----------------------------------------------------------------
   THE KEY CONSTRAINT
   For one show, a given seatNumber can appear only once.
   This is what prevents two concurrent bookings from both saving
   the same seat in Phase 6 — Mongo's unique index is atomic.
------------------------------------------------------------------ */
showSeatSchema.index({ showId: 1, seatNumber: 1 }, { unique: true });

showSeatSchema.methods.toPublicJSON = function () {
  return {
    id: this._id,
    seatNumber: this.seatNumber,
    row: this.row,
    column: this.column,
    state: this.state,
  };
};

export default mongoose.model('ShowSeat', showSeatSchema);