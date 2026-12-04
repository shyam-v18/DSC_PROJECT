// backend/controllers/movieController.js
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';

/* ---------------------------------------------------------------------
   GET /api/movies/active   (public — the landing page needs it logged out)
--------------------------------------------------------------------- */
export const getActiveMovie = async (_req, res) => {
  const movie = await Movie.findOne({ active: true }).sort({ updatedAt: -1 });
  return res.json({ movie: movie ? movie.toPublicJSON() : null });
};

/* ---------------------------------------------------------------------
   GET /api/movies   (admin only)
--------------------------------------------------------------------- */
export const listMovies = async (_req, res) => {
  const movies = await Movie.find().sort({ createdAt: -1 });
  return res.json({ movies: movies.map((m) => m.toPublicJSON()) });
};

/* ---------------------------------------------------------------------
   POST /api/movies   (admin only)
--------------------------------------------------------------------- */
export const createMovie = async (req, res) => {
  const { title, posterUrl, trailerUrl, description, active } = req.body;

  // Deactivate any existing active movie BEFORE creating a new active one.
  // Combined with the partial unique index this guarantees only one active.
  if (active) {
    await Movie.updateMany({ active: true }, { $set: { active: false } });
  }

  const movie = await Movie.create({
    title,
    posterUrl,
    trailerUrl: trailerUrl || '',
    description: description || '',
    active: !!active,
    createdBy: req.user._id,
  });

  return res.status(201).json({ movie: movie.toPublicJSON() });
};

/* ---------------------------------------------------------------------
   PUT /api/movies/:id   (admin only)
--------------------------------------------------------------------- */
export const updateMovie = async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) return res.status(404).json({ message: 'Movie not found' });

  const { title, posterUrl, trailerUrl, description, active } = req.body;

  if (title !== undefined) movie.title = title;
  if (posterUrl !== undefined) movie.posterUrl = posterUrl;
  if (trailerUrl !== undefined) movie.trailerUrl = trailerUrl;
  if (description !== undefined) movie.description = description;

  if (active === true) {
    await Movie.updateMany(
      { _id: { $ne: movie._id }, active: true },
      { $set: { active: false } }
    );
  }
  if (active !== undefined) movie.active = !!active;

  await movie.save();
  return res.json({ movie: movie.toPublicJSON() });
};

/* ---------------------------------------------------------------------
   DELETE /api/movies/:id   (admin only)
   Note: refusing to delete the active movie avoids a broken landing page.
--------------------------------------------------------------------- */
export const deleteMovie = async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) return res.status(404).json({ message: 'Movie not found' });

  if (movie.active) {
    return res.status(400).json({
      message: 'Deactivate this movie before deleting it.',
    });
  }

   const showCount = await Show.countDocuments({ movieId: movie._id });
  if (showCount > 0) {
    return res.status(400).json({
      message: `Cannot delete: ${showCount} show(s) reference this movie. Delete the shows first.`,
    });
  }

  await movie.deleteOne();
  return res.json({ message: 'Movie deleted' });
};