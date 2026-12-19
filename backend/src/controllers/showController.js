import Show from "../models/Show.js";
import Movie from "../models/Movie.js";
import { VALID_SEAT_SET, TOTAL_SEATS, sortSeatIds } from "../config/seatLayout.js";

export const createShow = async (req, res) => {
  try {
    const { movie, date, time, batch } = req.body;
    if (!movie || !date || !time || !batch) {
      return res.status(400).json({ message: "All fields are required" });
    }
    const movieExists = await Movie.findById(movie);
    if (!movieExists) return res.status(404).json({ message: "Movie not found" });

    const show = await Show.create({
      movie,
      date: new Date(date),
      time,
      batch,
      reservedSeats: [],
    });

    const populated = await show.populate("movie", "title posterUrl trailerUrl");
    res.status(201).json({
      message: "Show created",
      show: populated,
      totalSeats: TOTAL_SEATS,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getShows = async (req, res) => {
  try {
    const shows = await Show.find()
      .populate("movie", "title description posterUrl trailerUrl")
      .sort({ date: 1 });
    res.json({ shows, totalSeats: TOTAL_SEATS });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const updateShow = async (req, res) => {
  try {
    const show = await Show.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate("movie", "title posterUrl trailerUrl");
    if (!show) return res.status(404).json({ message: "Show not found" });
    res.json({ message: "Show updated", show });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const deleteShow = async (req, res) => {
  try {
    const show = await Show.findByIdAndDelete(req.params.id);
    if (!show) return res.status(404).json({ message: "Show not found" });
    res.json({ message: "Show deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const updateReservedSeats = async (req, res) => {
  try {
    const { reservedSeats } = req.body;
    if (!Array.isArray(reservedSeats)) {
      return res.status(400).json({ message: "reservedSeats must be an array" });
    }

    const invalid = reservedSeats.filter((s) => !VALID_SEAT_SET.has(s));
    if (invalid.length > 0) {
      return res.status(400).json({
        message: `Invalid seat IDs: ${invalid.slice(0, 5).join(", ")}`,
      });
    }

    const show = await Show.findById(req.params.id);
    if (!show) return res.status(404).json({ message: "Show not found" });

    show.reservedSeats = sortSeatIds(reservedSeats);
    await show.save();

    const populated = await show.populate("movie", "title posterUrl trailerUrl");
    res.json({ message: "Seats updated", show: populated });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};