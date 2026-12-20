import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ALL_BATCHES, formatBatch, isYearCourseBatch } from "../utils/batch";

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shows, setShows] = useState([]);
  const [totalSeats, setTotalSeats] = useState(0);
  const [bookedSeats, setBookedSeats] = useState(0);
  const [seatLimit, setSeatLimit] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/student/dashboard", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setShows(data.shows || []);
        setTotalSeats(data.totalSeats || 0);
        setBookedSeats(data.bookedSeats || 0);
        setSeatLimit(data.seatLimit || 1);
      })
      .catch(() => setShows([]))
      .finally(() => setLoading(false));
  }, []);

  const myBatch = formatBatch(user?.year, user?.course);

  const visibleShows =
    myBatch && !showAll
      ? shows.filter((s) => {
          const b = s.batch || "";
          if (b === ALL_BATCHES) return true;
          if (!isYearCourseBatch(b)) return true;
          return b === myBatch;
        })
      : shows;

  const hiddenCount = shows.length - visibleShows.length;

  const atLimit = bookedSeats >= seatLimit;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold">🎓 Student Dashboard</h1>
        <p className="mt-2 text-slate-400">Welcome, {user?.name}</p>

        {/* ---- Booking limit banner ---- */}
        <div
          className={`mt-6 rounded-xl border p-4 ${
            atLimit
              ? "border-amber-500/40 bg-amber-500/10"
              : "border-slate-800 bg-slate-900"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-400">Your ticket quota</p>
              <p className="mt-1 text-lg font-semibold text-white">
                <span className={atLimit ? "text-amber-400" : "text-emerald-400"}>
                  {bookedSeats}
                </span>{" "}
                / {seatLimit} seat{seatLimit > 1 ? "s" : ""} booked
              </p>
            </div>
            {atLimit && (
              <Link
                to="/my-bookings"
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 transition"
              >
                Manage My Bookings
              </Link>
            )}
          </div>
          {atLimit && (
            <p className="mt-2 text-xs text-amber-300">
              You've used your {seatLimit} ticket{seatLimit > 1 ? "s" : ""}.
              Cancel an existing booking to book again.
            </p>
          )}
        </div>

        {myBatch && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-sky-500/20 px-3 py-1 text-sm font-semibold text-sky-400">
              Batch: {myBatch}
            </span>
            <button
              onClick={() => setShowAll((v) => !v)}
              className="rounded-lg border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:border-sky-500 hover:text-sky-400 transition"
            >
              {showAll
                ? "Show only my batch"
                : `Show all shows${hiddenCount > 0 ? ` (+${hiddenCount})` : ""}`}
            </button>
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-slate-400">Loading shows...</p>
        ) : visibleShows.length === 0 ? (
          <p className="mt-8 text-slate-400">
            {myBatch && !showAll
              ? `No shows for ${myBatch} yet. Try "Show all shows".`
              : "No shows available yet."}
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleShows.map((show) => {
              const available = totalSeats - (show.reservedSeats?.length || 0);
              const soldOut = available === 0;
              const disabled = soldOut || atLimit;

              return (
                <div
                  key={show._id}
                  className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
                >
                  {show.movie?.posterUrl ? (
                    <img
                      src={show.movie.posterUrl}
                      alt={show.movie.title}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-slate-800 text-slate-500">
                      No Poster
                    </div>
                  )}
                  <div className="p-5">
                    <h2 className="text-lg font-semibold text-sky-400">
                      {show.movie?.title || "Unknown Movie"}
                    </h2>
                    <p className="mt-2 text-sm text-slate-300">
                      📅 {new Date(show.date).toLocaleDateString()} · 🕒 {show.time}
                    </p>
                    <p className="text-sm text-slate-300">🏷️ {show.batch}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      🪑{" "}
                      <span
                        className={
                          soldOut ? "text-red-400" : "text-emerald-400"
                        }
                      >
                        {available}
                      </span>{" "}
                      available{totalSeats ? ` / ${totalSeats}` : ""}
                    </p>
                    <button
                      onClick={() => navigate(`/booking/${show._id}`)}
                      disabled={disabled}
                      className="mt-4 w-full rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {soldOut
                        ? "Sold Out"
                        : atLimit
                        ? "Booking Limit Reached"
                        : "🎟️ Book 1 Seat"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;