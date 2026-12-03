// clientt/src/pages/LandingPage.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const dashFor = (role) =>
  role === 'ADMIN'
    ? '/admin/dashboard'
    : role === 'TEACHER'
    ? '/teacher/dashboard'
    : '/student/dashboard';

export default function LandingPage() {
  const { user, loading } = useAuth();
  const target = user ? dashFor(user.role) : '/login';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-cinema-black px-4">
      <h1 className="font-display text-6xl md:text-8xl tracking-widest text-gold text-center">
        COLLEGE MOVIE HALL
      </h1>
      <p className="text-neutral-400 text-center max-w-md">
        Private cinema for students, teachers, and admins.
      </p>

      <div className="flex items-center gap-3">
        {!loading && (
          <Link
            to={target}
            className="px-8 py-3 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft transition"
          >
            {user ? 'Go to Dashboard' : 'Login'}
          </Link>
        )}
      </div>

      <p className="text-xs text-neutral-600 mt-10">
        Phase 2 · Authentication online
      </p>
    </div>
  );
}