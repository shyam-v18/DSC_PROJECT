// backend/models/Booking.js
import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShowSeat',
      required: true,
    },
    seatNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      default: 'CONFIRMED',
      index: true,
    },
    bookedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },

    // Denormalized snapshot — protects past tickets from later edits
    snapshot: {
      movieTitle: String,
      date: String,
      startTime: String,
      endTime: String,
      posterUrl: String,
      userName: String,
      userEmail: String,
      userBranch: String,
      userGender: String,
      userRole: String,
    },
  },
  { timestamps: true }
);

/* -----------------------------------------------------------------
   THE CONSTRAINT (belt + suspenders with ShowSeat's unique index)
   A given (showId, seatId) can have at most ONE *active* booking.
   Cancelled bookings don't count (partialFilterExpression).
------------------------------------------------------------------ */
bookingSchema.index(
  { showId: 1, seatId: 1 },
  { unique: true, partialFilterExpression: { status: 'CONFIRMED' } }
);

bookingSchema.methods.toPublicJSON = function () {
  return {
    id: this._id,
    bookingId: this.bookingId,
    showId: this.showId,
    seatId: this.seatId,
    seatNumber: this.seatNumber,
    status: this.status,
    bookedAt: this.bookedAt,
    cancelledAt: this.cancelledAt,
    snapshot: this.snapshot,
  };
};

export default mongoose.model('Booking', bookingSchema);