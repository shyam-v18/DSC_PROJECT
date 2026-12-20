import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === "admin"
      ? "/admin/dashboard"
      : user?.role === "teacher"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const canBook = user && (user.role === "student" || user.role === "teacher");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-slate-900 text-white shadow-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-2xl font-bold">
          🎬 CineBook
        </Link>

        <div className="flex items-center gap-3">
          <Link to="/" className="text-sm hover:text-sky-400 transition">
            Home
          </Link>

          {canBook && (
            <Link
              to="/my-bookings"
              className="text-sm hover:text-sky-400 transition"
            >
              My Bookings
            </Link>
          )}

          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-lg border border-sky-500 px-4 py-2 text-sm font-medium text-sky-400 hover:bg-sky-500 hover:text-white transition"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 transition"
              >
                Signup
              </Link>
            </>
          ) : (
            <>
              <Link
                to={dashboardPath}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600 transition"
              >
                Dashboard
              </Link>
              <span className="hidden sm:inline text-sm text-slate-300">
                Hi, {user.name}
              </span>
              <span className="rounded-full bg-sky-500/20 px-3 py-1 text-xs font-semibold capitalize text-sky-400">
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 transition"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;