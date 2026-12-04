// clientt/src/pages/SeatBookingPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { showService } from '../services/showService.js';
import { seatService } from '../services/seatService.js';
import SeatGrid from '../components/SeatGrid.jsx';
import { formatDate } from '../utils/showDate.js';

export default function SeatBookingPage() {
  const { showId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [show, setShow] = useState(null);
  const [seatData, setSeatData] = useState(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id)
        ? prev.filter((id) => id !== seat.id)
        : prev.length >= 6
        ? prev
        : [...prev, seat.id]
    );
  };

  const selectedSeatNumbers = (seatData?.seats || [])
    .filter((s) => selectedSeatIds.includes(s.id))
    .map((s) => s.seatNumber)
    .sort();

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
                Selected seats
              </p>
              <p className="text-lg text-white mt-1">
                {selectedSeatNumbers.length === 0
                  ? 'None'
                  : selectedSeatNumbers.join(', ')}
              </p>
            </div>
            <button
              disabled={selectedSeatNumbers.length === 0}
              onClick={() =>
                alert(
                  'Booking API arrives in Phase 6. Your selection is ready: ' +
                    selectedSeatNumbers.join(', ')
                )
              }
              className="px-6 py-3 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Confirm Booking →
            </button>
          </div>
          <p className="text-neutral-600 text-xs mt-3">
            Phase 6 wires this button to <code>POST /api/bookings</code> with
            atomic seat locking.
          </p>
        </div>
      </main>
    </div>
  );
}