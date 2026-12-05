// clientt/src/pages/SeatBookingPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { showService } from '../services/showService.js';
import { seatService } from '../services/seatService.js';
import SeatGrid from '../components/SeatGrid.jsx';
import { formatDate } from '../utils/showDate.js';
import { bookingService } from '../services/bookingService.js';
// useNavigate and useAuth are already imported

export default function SeatBookingPage() {
  const { showId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [show, setShow] = useState(null);
  const [seatData, setSeatData] = useState(null);
  const [selectedSeatId, setSelectedSeatId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [booking, setBooking] = useState(false);
const [bookingError, setBookingError] = useState('');

  const backTo =
    user?.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard';

  useEffect(() => {
    (async () => {
      try {
        const [showRes, seatsRes] = await Promise.all([
          showService.getById(showId),
          seatService.list(showId),
        ]);
        setShow(showRes.show);
        setSeatData(seatsRes);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load show');
      } finally {
        setLoading(false);
      }
    })();
  }, [showId]);

  const toggleSeat = (seat) => {
  if (seat.state !== 'AVAILABLE') return;
  setSelectedSeatId((prev) => (prev === seat.id ? null : seat.id));
};

const confirmBooking = async () => {
  if (!selectedSeat) return;
  setBooking(true);
  setBookingError('');
  try {
    const { booking: created } = await bookingService.create(
      showId,
      selectedSeat.id
    );
    const ticketPath =
      user?.role === 'TEACHER'
        ? `/teacher/ticket/${created.id}`
        : `/student/ticket/${created.id}`;
    navigate(ticketPath, { replace: true });
  } catch (err) {
    const msg =
      err.response?.data?.message ||
      'Booking failed. Please try another seat.';
    setBookingError(msg);
    // Refresh seats so the UI reflects the current true state
    try {
      const fresh = await seatService.list(showId);
      setSeatData(fresh);
    } catch {
      /* ignore refresh failure */
    }
    setSelectedSeatId(null);
  } finally {
    setBooking(false);
  }
};

  const selectedSeat = (seatData?.seats || []).find(
  (s) => s.id === selectedSeatId
);
const selectedSeatNumbers = selectedSeat ? [selectedSeat.seatNumber] : []

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500 bg-cinema-black">
        Loading…
      </div>
    );
  }
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cinema-black px-4">
        <p className="text-red-400 text-center">{error}</p>
        <button
          onClick={() => navigate(backTo)}
          className="px-5 py-2 rounded bg-gold text-black font-semibold hover:bg-gold-soft"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-black">
      <header className="border-b border-cinema-border px-6 md:px-10 py-4 flex justify-between items-center">
        <div>
          <Link
            to={backTo}
            className="text-xs text-neutral-400 hover:text-gold"
          >
            ← Back
          </Link>
          <h1 className="font-display text-2xl text-gold tracking-wider mt-1">
            {show.movie?.title}
          </h1>
          <p className="text-neutral-500 text-xs mt-0.5">
            {formatDate(show.date)} · {show.startTime} – {show.endTime}
          </p>
        </div>
        {seatData && (
          <div className="text-right text-xs text-neutral-500">
            <p>
              <span className="text-gold font-semibold">
                {seatData.stats.available}
              </span>{' '}
              available
            </p>
            <p>{seatData.stats.total} total</p>
          </div>
        )}
      </header>

      <main className="px-4 md:px-10 py-10 max-w-4xl mx-auto">
        <SeatGrid
          seatConfiguration={seatData.seatConfiguration}
          seats={seatData.seats}
          selectedSeatIds={selectedSeatIds}
          onSeatClick={toggleSeat}
          size="lg"
        />

        <div className="mt-10 p-5 rounded-xl bg-cinema-surface border border-cinema-border">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <p className="text-xs uppercase tracking-wider text-neutral-400">
        Selected seat
      </p>
      <p className="text-lg text-white mt-1">
        {selectedSeat ? selectedSeat.seatNumber : 'None'}
      </p>
    </div>
    <button
      disabled={!selectedSeat || booking}
      onClick={confirmBooking}
      className="px-6 py-3 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft disabled:opacity-40 disabled:cursor-not-allowed transition"
    >
      {booking ? 'Booking…' : 'Confirm Booking →'}
    </button>
  </div>
  {bookingError && (
    <div className="mt-3 p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
      {bookingError}
    </div>
  )}
</div>
      </main>
    </div>
  );
}