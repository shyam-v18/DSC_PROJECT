import Movie from "../models/Movie.js";
import Show from "../models/Show.js";

export const createMovie = async (req, res) => {
  try {
    const { title, description, posterUrl, trailerUrl } = req.body;
    if (!title) return res.status(400).json({ message: "Title is required" });

    const movie = await Movie.create({ title, description, posterUrl, trailerUrl });
    res.status(201).json({ message: "Movie created", movie });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getMovies = async (req, res) => {
  try {
    const movies = await Movie.find().sort({ createdAt: -1 });
    res.json({ movies });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const updateMovie = async (req, res) => {
  try {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!movie) return res.status(404).json({ message: "Movie not found" });
    res.json({ message: "Movie updated", movie });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const deleteMovie = async (req, res) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.id);
    if (!movie) return res.status(404).json({ message: "Movie not found" });
    await Show.deleteMany({ movie: req.params.id }); // cascade delete shows
    res.json({ message: "Movie deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};