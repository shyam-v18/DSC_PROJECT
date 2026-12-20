import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import { TOTAL_SEATS } from "../config/seatLayout.js";
import { formatBatch } from "../config/batch.js";

const SEAT_LIMIT_BY_ROLE = {
  student: 1,
  teacher: 4,
};

export const getStudentDashboard = async (req, res) => {
  try {
    const [shows, bookings] = await Promise.all([
      Show.find()
        .populate("movie", "title description posterUrl trailerUrl")
        .sort({ date: 1 }),
      Booking.find({ user: req.user.id }),
    ]);
    const bookedSeats = bookings.reduce((sum, b) => sum + b.seats.length, 0);
    res.json({
      message: "Student dashboard",
      user: req.user,
      shows,
      totalSeats: TOTAL_SEATS,
      bookedSeats,
      seatLimit: SEAT_LIMIT_BY_ROLE.student,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getTeacherDashboard = async (req, res) => {
  try {
    const [shows, bookings] = await Promise.all([
      Show.find()
        .populate("movie", "title description posterUrl trailerUrl")
        .sort({ date: 1 }),
      Booking.find({ user: req.user.id }),
    ]);
    const bookedSeats = bookings.reduce((sum, b) => sum + b.seats.length, 0);
    res.json({
      message: "Teacher dashboard",
      user: req.user,
      shows,
      totalSeats: TOTAL_SEATS,
      bookedSeats,
      seatLimit: SEAT_LIMIT_BY_ROLE.teacher,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getAdminDashboard = async (req, res) => {
  try {
    const [movies, shows, userCount, studentCount, teacherCount, students] =
      await Promise.all([
        Movie.find().sort({ createdAt: -1 }),
        Show.find().populate("movie", "title posterUrl").sort({ date: 1 }),
        User.countDocuments(),
        User.countDocuments({ role: "student" }),
        User.countDocuments({ role: "teacher" }),
        User.find({ role: "student" }).select("year course").lean(),
      ]);

    const comboSet = new Set();
    students.forEach((s) => {
      const label = formatBatch(s.year, s.course);
      if (label) comboSet.add(label);
    });
    const yearCourseCombos = [...comboSet].sort();

    res.json({
      message: "Admin dashboard",
      user: req.user,
      stats: {
        totalUsers: userCount,
        students: studentCount,
        teachers: teacherCount,
        admins: userCount - studentCount - teacherCount,
        totalMovies: movies.length,
        totalShows: shows.length,
      },
      movies,
      shows,
      totalSeats: TOTAL_SEATS,
      yearCourseCombos,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};