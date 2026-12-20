import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shows, setShows] = useState([]);
  const [totalSeats, setTotalSeats] = useState(0);
  const [bookedSeats, setBookedSeats] = useState(0);
  const [seatLimit, setSeatLimit] = useState(4);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/teacher/dashboard", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setShows(data.shows || []);
        setTotalSeats(data.totalSeats || 0);
        setBookedSeats(data.bookedSeats || 0);
        setSeatLimit(data.seatLimit || 4);
      })
      .catch(() => setShows([]))
      .finally(() => setLoading(false));
  }, []);

  const remaining = seatLimit - bookedSeats;
  const atLimit = remaining <= 0;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold">👨‍🏫 Teacher Dashboard</h1>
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
                {!atLimit && (
                  <span className="ml-2 text-sm font-normal text-slate-400">
                    ({remaining} remaining)
                  </span>
                )}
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
              You've used all {seatLimit} of your seats. Cancel a booking to book again.
            </p>
          )}
        </div>

        {loading ? (
          <p className="mt-8 text-slate-400">Loading shows...</p>
        ) : shows.length === 0 ? (
          <p className="mt-8 text-slate-400">No shows available yet.</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shows.map((show) => {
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
                    <h2 className="text-lg font-semibold text-amber-400">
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
                      className="mt-4 w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {soldOut
                        ? "Sold Out"
                        : atLimit
                        ? "Booking Limit Reached"
                        : `🎟️ Book up to ${remaining} Seat${remaining > 1 ? "s" : ""}`}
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

export default TeacherDashboard;