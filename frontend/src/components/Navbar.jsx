import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-ink/90 backdrop-blur">
      <nav className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5">
                <Link to="/" className="font-display text-2xl font-extrabold">
          DS<span className="text-marquee">C</span>
        </Link>

        {!loading && (
          <div className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span className="grid size-9 place-items-center rounded-full bg-marquee font-semibold text-ink">
                  {user.name?.[0]?.toUpperCase()}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-xs capitalize text-muted">{user.role}</p>
                </div>
                <button onClick={handleLogout} className="btn btn-ghost">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">Log in</Link>
                <Link to="/signup" className="btn btn-primary">Sign up</Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;