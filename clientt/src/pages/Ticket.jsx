// clientt/src/pages/Ticket.jsx
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingService } from '../services/bookingService.js';
import TicketCard from '../components/TicketCard.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function Ticket() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const backTo =
    user?.role === 'TEACHER' ? '/teacher/history' : '/student/history';

  useEffect(() => {
    (async () => {
      try {
        const { booking } = await bookingService.getById(bookingId);
        setBooking(booking);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load ticket');
      } finally {
        setLoading(false);
      }
    })();
  }, [bookingId]);

  const onCancel = async () => {
    if (!window.confirm('Cancel this booking? The seat will be released.')) {
      return;
    }
    setCancelling(true);
    try {
      const { booking } = await bookingService.cancel(bookingId);
      setBooking(booking);
    } catch (err) {
      setError(err.response?.data?.message || 'Cancel failed');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500 bg-cinema-black">
        Loading ticket…
      </div>
    );
  }
  if (error && !booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cinema-black px-4">
        <p className="text-red-400 text-center">{error}</p>
        <Link
          to={backTo}
          className="px-5 py-2 rounded bg-gold text-black font-semibold hover:bg-gold-soft"
        >
          Back to history
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-black px-4 py-10 flex flex-col items-center">
      <div className="w-full max-w-md mb-4">
        <Link
          to={backTo}
          className="text-sm text-neutral-400 hover:text-gold"
        >
          ← Booking history
        </Link>
      </div>

      <TicketCard booking={booking} />

      {error && (
        <div className="mt-4 max-w-md w-full p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
        >
          Print / Save PDF
        </button>
        {booking.status === 'CONFIRMED' && (
          <button
            onClick={onCancel}
            disabled={cancelling}
            className="px-4 py-2 rounded bg-red-950/60 text-red-300 hover:bg-red-900/60 disabled:opacity-50"
          >
            {cancelling ? 'Cancelling…' : 'Cancel Booking'}
          </button>
        )}
      </div>
    </div>
  );
}