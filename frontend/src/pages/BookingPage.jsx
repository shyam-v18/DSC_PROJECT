import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SeatPicker3D from "../components/admin/SeatPicker3D";
import { useAuth } from "../context/AuthContext";

const MAX_SEATS_BY_ROLE = {
  student: 1,
  teacher: 4,
};

const BookingPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch(`http://localhost:5000/api/shows/${showId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((d) => {
        if (d.message) throw new Error(d.message);
        setShow(d.show);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [showId, token]);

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
  const maxSelect = MAX_SEATS_BY_ROLE[user?.role] ?? 1;

  return (
    <SeatPicker3D
      mode="book"
      initialReserved={show.reservedSeats || []}
      maxSelect={maxSelect}
      title={`Book Seats · ${movieTitle} · ${dateLabel} ${show.time} · max ${maxSelect}`}
      onConfirm={handleConfirm}
      onCancel={() => navigate(-1)}
    />
  );
};

export default BookingPage;