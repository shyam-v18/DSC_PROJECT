import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import { TOTAL_SEATS } from "../config/seatLayout.js";

const SEAT_LIMIT_BY_ROLE = { student: 1, teacher: 4 };

/* ---- normalize audiences (handles legacy single field) ---- */
function getAudiences(show) {
  if (Array.isArray(show.audiences) && show.audiences.length > 0) return show.audiences;
  if (show.audience) return [show.audience]; // legacy single
  return [];
}

function getYears(show) {
  if (show.years && show.years.length > 0) return show.years;
  if (show.year) return [show.year];
  return [];
}

function getCourses(show) {
  if (show.courses && show.courses.length > 0) return show.courses;
  if (show.course) return [show.course];
  return [];
}

/* ---- student visibility ---- */
function studentCanSee(show, user) {
  const auds = getAudiences(show);
  if (auds.length === 0) return true; // legacy / unknown → everyone

  // Girls branch: all female students
  if (auds.includes("girls") && user.gender === "female") return true;

  // Boys branch: male students matching year + course
  if (auds.includes("boys") && user.gender === "male") {
    const ys = getYears(show);
    const cs = getCourses(show);
    if (ys.includes(user.year) && cs.includes(user.course)) return true;
  }

  // Legacy "students" branch (old data) → both genders, year + course
  if (auds.includes("students")) {
    const ys = getYears(show);
    const cs = getCourses(show);
    if (ys.includes(user.year) && cs.includes(user.course)) return true;
  }

  return false;
}

/* ---- teacher visibility ---- */
function teacherCanSee(show) {
  const auds = getAudiences(show);
  if (auds.length === 0) return true; // legacy
  return auds.includes("teachers");
}

export const getStudentDashboard = async (req, res) => {
  try {
    const [allShows, user, bookings] = await Promise.all([
      Show.find()
        .populate("movie", "title description posterUrl trailerUrl")
        .sort({ date: 1 }),
      User.findById(req.user.id),
      Booking.find({ user: req.user.id }),
    ]);

    const shows = allShows.filter((s) => studentCanSee(s, user));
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
    const [allShows, bookings] = await Promise.all([
      Show.find()
        .populate("movie", "title description posterUrl trailerUrl")
        .sort({ date: 1 }),
      Booking.find({ user: req.user.id }),
    ]);

    const shows = allShows.filter(teacherCanSee);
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

    const courseSet = new Set();
    students.forEach((s) => {
      if (s.course) courseSet.add(s.course);
    });
    const courses = [...courseSet].sort();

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
      courses,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};