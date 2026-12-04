// clientt/src/pages/LandingPage.jsx
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { movieService } from '../services/movieService.js';
import MovieHero from '../components/MovieHero.jsx';
import Trailer from '../components/Trailer.jsx';

const dashFor = (role) =>
  role === 'ADMIN'
    ? '/admin/dashboard'
    : role === 'TEACHER'
    ? '/teacher/dashboard'
    : '/student/dashboard';

export default function LandingPage() {
  const { user, loading: authLoading } = useAuth();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { movie } = await movieService.getActive();
        if (!cancelled) setMovie(movie);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || 'Failed to load movie');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const target = user ? dashFor(user.role) : '/login';
  const label = user ? 'Go to Dashboard' : 'Login';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500 bg-cinema-black">
        Loading…
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-400 bg-cinema-black px-4 text-center">
        {error}
      </div>
    );
  }

  // No active movie → friendly placeholder so the landing page never breaks
  if (!movie) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-cinema-black px-4">
        <h1 className="font-display text-5xl md:text-7xl tracking-widest text-gold text-center">
          COLLEGE MOVIE HALL
        </h1>
        <p className="text-neutral-400 text-center max-w-md">
          No movie has been scheduled yet. Please check back soon.
        </p>
        {!authLoading && (
          <Link
            to={target}
            className="px-8 py-3 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft transition"
          >
            {label}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-black">
      <MovieHero
        movie={movie}
        loginTarget={target}
        loginLabel={label}
        showLogin={!authLoading}
      />
      <Trailer url={movie.trailerUrl} />
    </div>
  );
}