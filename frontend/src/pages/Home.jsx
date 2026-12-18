import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SeatPreview from "../components/SeatPreview";

const Home = () => {
  const { user } = useAuth();

  return (
    <main className="overflow-hidden">
      <section className="relative isolate mx-auto grid min-h-[calc(100vh-4.5rem)] max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.2fr_1fr]">
        <div className="blob absolute -left-24 top-10 -z-10 size-96 rounded-full bg-marquee/20 blur-3xl" />

        <div>
          <h1
            aria-label="DSC"
            className="text-[clamp(7rem,22vw,15rem)] font-extrabold leading-[0.85]"
          >
            {["D", "S", "C"].map((ch, i) => (
              <span
                key={ch}
                aria-hidden="true"
                className={`letter ${i === 2 ? "text-marquee" : ""}`}
                style={{ "--i": i }}
              >
                {ch}
              </span>
            ))}
          </h1>

          {user && (
            <p className="fade-up mt-6 text-xl font-semibold" style={{ "--d": "500ms" }}>
              Welcome back, {user.name}.
            </p>
          )}

          <p className="fade-up mt-4 max-w-md text-lg text-muted" style={{ "--d": "650ms" }}>
            Find a movie, pick your showtime and reserve your seat in seconds.
          </p>

          {!user && (
            <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ "--d": "800ms" }}>
              <Link to="/signup" className="btn btn-primary">Create account</Link>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
            </div>
          )}
        </div>

        <SeatPreview />
      </section>
    </main>
  );
};

export default Home;