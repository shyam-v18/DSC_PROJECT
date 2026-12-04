// clientt/src/pages/AdminDashboard.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const sections = [
  { to: '/admin/movies', label: 'Movies', hint: 'Create, edit, activate' },
  { to: '/admin/shows', label: 'Shows', hint: 'Schedule date, time, audience' },
  { to: '/admin/seats', label: 'Seats', hint: 'Block / unblock / reserve' },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen p-6 md:p-10 bg-cinema-black">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="font-display text-3xl md:text-4xl text-gold tracking-wider">
              ADMIN DASHBOARD
            </h1>
            <p className="text-neutral-500 text-sm mt-1">
              Welcome, {user?.name}
            </p>
          </div>
          <button
            onClick={logout}
            className="text-sm text-neutral-400 hover:text-gold"
          >
            Logout
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sections.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className="p-6 rounded-xl bg-cinema-surface border border-cinema-border hover:border-gold transition"
            >
              <h3 className="font-display text-xl text-gold">{s.label}</h3>
              <p className="text-neutral-500 text-sm mt-1">{s.hint}</p>
            </Link>
          ))}
        </div>

        <p className="text-neutral-600 text-sm mt-10">
          More sections (Shows, Seats, Bookings, Users, Notifications) arrive
          in Phase 4+.
        </p>
      </div>
    </div>
  );
}