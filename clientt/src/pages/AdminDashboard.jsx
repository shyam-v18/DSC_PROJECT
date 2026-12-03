import { useAuth } from '../hooks/useAuth.js';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen p-8 bg-cinema-black">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="font-display text-3xl text-gold tracking-wider">
            ADMIN DASHBOARD
          </h1>
          <button
            onClick={logout}
            className="text-sm text-neutral-400 hover:text-gold"
          >
            Logout
          </button>
        </div>
        <div className="p-6 rounded-xl bg-cinema-surface border border-cinema-border">
          <p className="text-neutral-300">
            Welcome, <span className="text-gold">{user?.name}</span>
          </p>
          <p className="text-neutral-500 text-sm mt-2">{user?.email}</p>
          <p className="text-neutral-600 text-sm mt-6">
            Movie / show / seat management arrives in Phase 3+.
          </p>
        </div>
      </div>
    </div>
  );
}