// clientt/src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

const dashFor = (role) =>
  role === 'ADMIN'
    ? '/admin/dashboard'
    : role === 'TEACHER'
    ? '/teacher/dashboard'
    : '/student/dashboard';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-400">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashFor(user.role)} replace />;
  }

  return children;
}