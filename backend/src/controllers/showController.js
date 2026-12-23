import Show from "../models/Show.js";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import { VALID_SEAT_SET, TOTAL_SEATS, sortSeatIds } from "../config/seatLayout.js";
import { sendShowNotification } from "./pushController.js";


const VALID_AUDIENCES = ["boys", "girls", "teachers"];

export const createShow = async (req, res) => {
  try {
    const { movie, date, time, audiences, years, courses } = req.body;

    if (!movie || !date || !time) {
      return res.status(400).json({ message: "Movie, date and time are required" });
    }
    if (!Array.isArray(audiences) || audiences.length === 0) {
      return res.status(400).json({ message: "Pick at least one audience (Boys / Girls / Teachers)" });
    }

    const invalid = audiences.filter((a) => !VALID_AUDIENCES.includes(a));
    if (invalid.length > 0) {
      return res.status(400).json({ message: `Invalid audience: ${invalid.join(", ")}` });
    }

    const cleanAudiences = [...new Set(audiences)];

    let cleanYears = [];
    let cleanCourses = [];

    if (cleanAudiences.includes("boys")) {
      if (!Array.isArray(years) || years.length === 0) {
        return res.status(400).json({ message: "Boys shows need at least one year" });
      }
      if (!Array.isArray(courses) || courses.length === 0) {
        return res.status(400).json({ message: "Boys shows need at least one course" });
      }
      cleanYears = [...new Set(years.map((y) => String(y).trim()).filter(Boolean))];
      cleanCourses = [...new Set(courses.map((c) => String(c).trim()).filter(Boolean))];
      if (cleanYears.length === 0) {
        return res.status(400).json({ message: "At least one valid year required for boys" });
      }
      if (cleanCourses.length === 0) {
        return res.status(400).json({ message: "At least one valid course required for boys" });
      }
    }

    const movieExists = await Movie.findById(movie);
    if (!movieExists) return res.status(404).json({ message: "Movie not found" });

    const show = await Show.create({
      movie,
      date: new Date(date),
      time,
      audiences: cleanAudiences,
      years: cleanYears,
      courses: cleanCourses,
      reservedSeats: [],
    });

    const populated = await show.populate("movie", "title posterUrl trailerUrl");
    sendShowNotification(show, populated.movie.title).catch(console.error);

res.status(201).json({ message: "Show created", show: populated });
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

export const getShowById = async (req, res) => {
  try {
    const show = await Show.findById(req.params.id)
      .populate("movie", "title description posterUrl trailerUrl");
    if (!show) return res.status(404).json({ message: "Show not found" });
    res.json({ show, totalSeats: TOTAL_SEATS });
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
    await Booking.deleteMany({ show: req.params.id });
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
      return res.status(400).json({ message: `Invalid seat IDs: ${invalid.slice(0, 5).join(", ")}` });
    }

    const show = await Show.findById(req.params.id);
    if (!show) return res.status(404).json({ message: "Show not found" });

    const oldSet = new Set(show.reservedSeats);
    const newSet = new Set(reservedSeats);
    const removedSeats = [...oldSet].filter((s) => !newSet.has(s));

    show.reservedSeats = sortSeatIds(reservedSeats);
    await show.save();

    if (removedSeats.length > 0) {
      const bookings = await Booking.find({ show: show._id });
      for (const b of bookings) {
        const remaining = b.seats.filter((s) => !removedSeats.includes(s));
        if (remaining.length === 0) {
          await Booking.findByIdAndDelete(b._id);
        } else if (remaining.length !== b.seats.length) {
          b.seats = remaining;
          await b.save();
        }
      }
    }

    const populated = await show.populate("movie", "title posterUrl trailerUrl");
    res.json({ message: "Seats updated", show: populated });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};