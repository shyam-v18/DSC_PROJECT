// backend/models/Movie.js
import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    posterUrl: { type: String, required: true, trim: true },
    trailerUrl: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    active: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

/**
 * Only ONE movie can be active at a time.
 * A partial unique index enforces this at the DB level:
 * only docs with active:true are indexed, so we can have
 * many inactive movies but at most one active.
 */
movieSchema.index(
  { active: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);

movieSchema.methods.toPublicJSON = function () {
  return {
    id: this._id,
    title: this.title,
    posterUrl: this.posterUrl,
    trailerUrl: this.trailerUrl,
    description: this.description,
    active: this.active,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('Movie', movieSchema);