import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatAudience } from "../utils/audience";

const MyBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const token = localStorage.getItem("token");

  const loadBookings = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/bookings/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      setBookings(d.bookings || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBookings(); }, []);

  const handleCancel = async (booking) => {
    const title = booking.show?.movie?.title || "this show";
    const dateLabel = booking.show ? new Date(booking.show.date).toLocaleDateString() : "—";
    const confirmed = window.confirm(
      `Cancel booking for "${title}" on ${dateLabel}?\n\nSeats: ${booking.seats.join(", ")}`
    );
    if (!confirmed) return;

    setCancellingId(booking._id);
    try {
      const res = await fetch(`http://localhost:5000/api/bookings/${booking._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message);
      loadBookings();
    } catch (err) {
      alert(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-400">Loading...</div>;

  const dashboardPath = user?.role === "teacher" ? "/teacher/dashboard" : "/student/dashboard";

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold">🎟️ My Bookings</h1>
        <p className="mt-2 text-slate-400">Welcome, {user?.name}</p>

        {bookings.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
            <p className="text-slate-400">You haven't booked any shows yet.</p>
            <Link
              to={dashboardPath}
              className="mt-4 inline-block rounded-lg bg-sky-500 px-6 py-2 text-sm font-medium text-white hover:bg-sky-600"
            >
              Browse Shows
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {bookings.map((b) => (
              <div key={b._id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-sky-400">
                      {b.show?.movie?.title || "Unknown Movie"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      📅 {b.show ? new Date(b.show.date).toLocaleDateString() : "—"} · 🕒 {b.show?.time}
                    </p>
                    {b.show && (
                      <p className="mt-1 text-sm text-slate-400">🎯 {formatAudience(b.show)}</p>
                    )}
                    <p className="mt-2 text-sm text-slate-300">
                      🪑 Seats: <span className="font-semibold text-emerald-400">{b.seats.join(", ")}</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Booked on {new Date(b.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCancel(b)}
                    disabled={cancellingId === b._id}
                    className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60"
                  >
                    {cancellingId === b._id ? "Cancelling..." : "Cancel Booking"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;