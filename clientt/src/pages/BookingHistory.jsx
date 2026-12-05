// clientt/src/pages/BookingHistory.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate } from '../utils/showDate.js';

export default function BookingHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const dashPath =
    user?.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard';
  const ticketPath =
    user?.role === 'TEACHER' ? '/teacher/ticket' : '/student/ticket';

  useEffect(() => {
    (async () => {
      try {
        const { bookings } = await bookingService.my();
        setBookings(bookings);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load history');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-cinema-black px-6 md:px-10 py-10">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            to={dashPath}
            className="text-sm text-neutral-400 hover:text-gold"
          >
            ← Dashboard
          </Link>
          <h1 className="font-display text-3xl text-gold tracking-wider mt-2">
            MY BOOKINGS
          </h1>
        </div>

        {loading ? (
          <p className="text-neutral-500">Loading…</p>
        ) : error ? (
          <div className="p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 rounded-xl bg-cinema-surface border border-cinema-border text-neutral-400 text-center">
            No bookings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const s = b.snapshot || {};
              const isCancelled = b.status === 'CANCELLED';
              return (
                <button
                  key={b.id}
                  onClick={() => navigate(`${ticketPath}/${b.id}`)}
                  className={`w-full text-left p-4 rounded-xl border flex flex-col md:flex-row gap-4 transition ${
                    isCancelled
                      ? 'bg-neutral-950/50 border-cinema-border opacity-70 hover:opacity-100'
                      : 'bg-cinema-surface border-cinema-border hover:border-gold'
                  }`}
                >
                  <div className="md:w-24 shrink-0">
                    {s.posterUrl ? (
                      <img
                        src={s.posterUrl}
                        alt={s.movieTitle}
                        className="w-full h-24 md:h-20 object-cover rounded"
                        onError={(e) => (e.currentTarget.style.display = 'none')}
                      />
                    ) : (
                      <div className="w-full h-20 bg-neutral-900 rounded" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg text-white">
                        {s.movieTitle || 'Movie'}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          isCancelled
                            ? 'bg-red-950/60 text-red-300'
                            : 'bg-green-900/40 text-green-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <p className="text-gold text-sm mt-1">
                      {formatDate(s.date)} · {s.startTime} – {s.endTime} · Seat{' '}
                      <span className="font-bold">{b.seatNumber}</span>
                    </p>
                    <p className="text-neutral-500 text-xs mt-1 font-mono">
                      {b.bookingId}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}