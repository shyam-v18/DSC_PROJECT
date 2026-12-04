// clientt/src/pages/admin/Seats.jsx
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { showService } from '../../services/showService.js';
import { seatService } from '../../services/seatService.js';
import SeatGrid from '../../components/SeatGrid.jsx';
import { formatDate } from '../../utils/showDate.js';

export default function AdminSeats() {
  const [shows, setShows] = useState([]);
  const [selectedShowId, setSelectedShowId] = useState('');
  const [seatData, setSeatData] = useState(null);
  const [loadingShows, setLoadingShows] = useState(true);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [error, setError] = useState('');

  // Load shows once
  useEffect(() => {
    (async () => {
      try {
        const { shows } = await showService.list();
        setShows(shows);
        if (shows[0]) setSelectedShowId(shows[0].id);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load shows');
      } finally {
        setLoadingShows(false);
      }
    })();
  }, []);

  // Load seats when a show is selected
  useEffect(() => {
    if (!selectedShowId) return;
    setLoadingSeats(true);
    (async () => {
      try {
        const data = await seatService.list(selectedShowId);
        setSeatData(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load seats');
      } finally {
        setLoadingSeats(false);
      }
    })();
  }, [selectedShowId]);

  const refresh = async () => {
    if (!selectedShowId) return;
    const data = await seatService.list(selectedShowId);
    setSeatData(data);
  };

  const onSeatClick = async (seat) => {
    if (seat.state === 'BOOKED') {
      alert('This seat is booked. It cannot be blocked from here.');
      return;
    }
    const action =
      seat.state === 'AVAILABLE'
        ? 'block'
        : 'unblock'; // BLOCKED or RESERVED → unblock to AVAILABLE
    try {
      if (action === 'block') {
        await seatService.block(selectedShowId, seat.id);
      } else {
        await seatService.unblock(selectedShowId, seat.id);
      }
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  };

  const onReserveSeat = async () => {
    const num = window.prompt(
      'Seat number to reserve (e.g. A1). Leave blank to cancel.'
    );
    if (!num) return;
    const seat = seatData.seats.find(
      (s) => s.seatNumber.toUpperCase() === num.trim().toUpperCase()
    );
    if (!seat) {
      alert('Seat not found');
      return;
    }
    try {
      await seatService.reserve(selectedShowId, seat.id);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Reserve failed');
    }
  };

  const currentShow = useMemo(
    () => shows.find((s) => s.id === selectedShowId),
    [shows, selectedShowId]
  );

  if (loadingShows) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500 bg-cinema-black">
        Loading shows…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-black p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h1 className="font-display text-3xl md:text-4xl text-gold tracking-wider">
              SEAT MANAGEMENT
            </h1>
            <p className="text-neutral-500 text-sm mt-1">
              Click a seat to toggle BLOCKED. Booked seats cannot be blocked.
            </p>
          </div>
          <Link
            to="/admin/dashboard"
            className="text-sm text-neutral-400 hover:text-gold"
          >
            ← Dashboard
          </Link>
        </div>

        <div className="flex flex-wrap gap-3 items-end mb-6">
          <div>
            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
              Show
            </label>
            <select
              value={selectedShowId}
              onChange={(e) => setSelectedShowId(e.target.value)}
              className="px-3 py-2 rounded bg-cinema-surface border border-cinema-border text-white outline-none focus:border-gold min-w-[280px]"
            >
              {shows.length === 0 && <option value="">No shows</option>}
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.movie?.title || 'Unknown'} — {s.date} {s.startTime}
                  {s.published ? '' : ' (DRAFT)'}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={onReserveSeat}
            disabled={!seatData}
            className="px-4 py-2 rounded bg-yellow-900/40 text-yellow-300 hover:bg-yellow-900/60 disabled:opacity-40"
          >
            + Reserve seat
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        )}

        {currentShow && (
          <div className="mb-4 text-sm text-neutral-400">
            <span className="text-gold">{currentShow.movie?.title}</span> ·{' '}
            {formatDate(currentShow.date)} · {currentShow.startTime} –{' '}
            {currentShow.endTime}
          </div>
        )}

        {loadingSeats || !seatData ? (
          <p className="text-neutral-500">Loading seats…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6">
              {[
                ['Total', seatData.stats.total],
                ['Available', seatData.stats.available],
                ['Booked', seatData.stats.booked],
                ['Blocked', seatData.stats.blocked],
                ['Reserved', seatData.stats.reserved],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="p-3 rounded-lg bg-cinema-surface border border-cinema-border"
                >
                  <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                    {label}
                  </p>
                  <p className="text-lg text-gold font-semibold">{val}</p>
                </div>
              ))}
            </div>

            <SeatGrid
              seatConfiguration={seatData.seatConfiguration}
              seats={seatData.seats}
              onSeatClick={onSeatClick}
              isAdmin
              size="md"
            />
          </>
        )}
      </div>
    </div>
  );
}