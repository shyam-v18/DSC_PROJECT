
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth.js';
import { showService } from '../services/showService.js';
import ShowCard from '../components/ShowCard.jsx';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { shows } = await showService.listMine();
        setShows(shows);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Failed to load shows'
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-cinema-black">
      <header className="border-b border-cinema-border px-6 md:px-10 py-4 flex justify-between items-center">
        <div>
          <h1 className="font-display text-2xl text-gold tracking-wider">
            COLLEGE MOVIE HALL
          </h1>

          <p className="text-neutral-500 text-xs">
            {user?.name} · {user?.branch} · {user?.gender}
          </p>
        </div>

        {/* Header Navigation */}
        <div className="flex items-center gap-4">
          <Link
            to="/student/history"
            className="text-sm text-neutral-400 hover:text-gold"
          >
            My Bookings
          </Link>

          <button
            onClick={logout}
            className="text-sm text-neutral-400 hover:text-gold"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="px-6 md:px-10 py-8 max-w-5xl mx-auto">
        <h2 className="font-display text-3xl text-white mb-1">
          ELIGIBLE SHOWS
        </h2>

        <p className="text-neutral-500 text-sm mb-6">
          Only published shows matching your branch and gender appear here.
        </p>

        {loading ? (
          <p className="text-neutral-500">Loading…</p>
        ) : error ? (
          <div className="p-4 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        ) : shows.length === 0 ? (
          <div className="p-10 rounded-xl bg-cinema-surface border border-cinema-border text-neutral-400 text-center">
            No eligible shows right now. Check back soon.
          </div>
        ) : (
          <div className="space-y-4">
            {shows.map((s) => (
              <ShowCard
                key={s.id}
                show={s}
                onBook={(id) => navigate(`/student/show/${id}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
