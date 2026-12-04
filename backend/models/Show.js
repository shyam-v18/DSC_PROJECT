// backend/models/Show.js
import mongoose from 'mongoose';

const showSchema = new mongoose.Schema(
  {
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    // Wall-clock date/time as strings — avoids timezone drift entirely.
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    // Empty array = no restriction (all genders / all branches)
    allowedGenders: {
      type: [{ type: String, enum: ['MALE', 'FEMALE'] }],
      default: [],
    },
    allowedBranches: {
      type: [{ type: String, uppercase: true, trim: true }],
      default: [],
    },
    teacherAllowed: { type: Boolean, default: false },
    published: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        seatConfiguration: {
      rows: { type: [String], default: ['A', 'B', 'C', 'D', 'E'] },
      seatsPerRow: { type: Number, default: 8 },
    },
  },
  { timestamps: true }
);


// Fast path for "upcoming shows sorted by date/time"
showSchema.index({ date: 1, startTime: 1 });

showSchema.methods.toPublicJSON = function () {
  const movie = this.populated('movieId') ? this.movieId : null;
  return {
    id: this._id,
    movieId: movie ? movie._id : this.movieId,
    movie: movie
      ? {
          id: movie._id,
          title: movie.title,
          posterUrl: movie.posterUrl,
          description: movie.description,
        }
      : null,
    date: this.date,
    startTime: this.startTime,
    endTime: this.endTime,
    allowedGenders: this.allowedGenders,
    allowedBranches: this.allowedBranches,
    teacherAllowed: this.teacherAllowed,
    published: this.published,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    seatConfiguration: this.seatConfiguration,
  };
};

export default mongoose.model('Show', showSchema);