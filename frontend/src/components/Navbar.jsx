import { Link, NavLink, useNavigate } from "react-router-dom";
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
    // h-18 (4.5rem) is deliberate: Home and the auth popup size themselves around 4.5rem
    <nav className="sticky top-0 z-50 h-18 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          DS<span className="text-marquee">C</span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <NavLink to="/" end className="nav-link hidden sm:inline">Home</NavLink>

          {canBook && (
            <NavLink to="/my-bookings" className="nav-link">My Bookings</NavLink>
          )}

          {!user ? (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <NavLink to={dashboardPath} className="nav-link">Dashboard</NavLink>
              <span className="chip hidden capitalize sm:inline-flex" title={`Signed in as ${user.name}`}>
                {user.name} · {user.role}
              </span>
              <button onClick={handleLogout} className="btn btn-ghost btn-sm">Log out</button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;