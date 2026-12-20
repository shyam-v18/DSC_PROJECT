import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SeatPicker3D from "../components/admin/SeatPicker3D";
import { useAuth } from "../context/AuthContext";

const MAX_SEATS_BY_ROLE = { student: 1, teacher: 4 };

const BookingPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [show, setShow] = useState(null);
  const [bookedSeats, setBookedSeats] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const run = async () => {
      try {
        const dashEndpoint =
          user?.role === "teacher"
            ? "http://localhost:5000/api/teacher/dashboard"
            : "http://localhost:5000/api/student/dashboard";

        const [showRes, dashRes] = await Promise.all([
          fetch(`http://localhost:5000/api/shows/${showId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(dashEndpoint, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const showData = await showRes.json();
        const dashData = await dashRes.json();

        if (showData.message) throw new Error(showData.message);

        setShow(showData.show);
        setBookedSeats(dashData.bookedSeats || 0);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [showId, token, user?.role]);

  const handleConfirm = async (seats) => {
    if (seats.length === 0) {
      alert("Please select at least one seat.");
      return;
    }
    try {
      const res = await fetch("http://localhost:5000/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ showId, seats }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || "Booking failed");
      navigate("/my-bookings");
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading)
    return <div className="p-10 text-center text-slate-400">Loading...</div>;
  if (error)
    return (
      <div className="p-10 text-center text-red-400">
        {error}
        <div className="mt-4">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500"
          >
            ← Go Back
          </button>
        </div>
      </div>
    );
  if (!show) return null;

  const movieTitle = show.movie?.title || "Show";
  const dateLabel = new Date(show.date).toLocaleDateString();

  const roleLimit = MAX_SEATS_BY_ROLE[user?.role] ?? 1;
  const remaining = Math.max(0, roleLimit - bookedSeats);

  if (remaining <= 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
        <div className="max-w-md rounded-xl border border-amber-500/40 bg-amber-500/10 p-8 text-center">
          <h2 className="text-xl font-bold text-amber-400">Booking Limit Reached</h2>
          <p className="mt-3 text-sm text-slate-300">
            You have already used all {roleLimit} of your seats.
            Cancel a booking from My Bookings to book again.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => navigate("/my-bookings")}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600"
            >
              My Bookings
            </button>
            <button
              onClick={() => navigate(-1)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SeatPicker3D
      mode="book"
      initialReserved={show.reservedSeats || []}
      maxSelect={remaining}
      title={`Book Seats · ${movieTitle} · ${dateLabel} ${show.time} · ${remaining} seat${remaining > 1 ? "s" : ""} left`}
      onConfirm={handleConfirm}
      onCancel={() => navigate(-1)}
    />
  );
};

export default BookingPage;