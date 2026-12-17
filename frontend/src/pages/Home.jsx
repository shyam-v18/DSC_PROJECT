import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h1 className="text-4xl font-bold sm:text-6xl">
          Book Your Next <span className="text-sky-400">Movie Experience</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
          Find the latest movies, pick your showtime, and reserve your seat in seconds.
        </p>

        {user ? (
          <div className="mt-10">
            <p className="text-lg text-slate-300">
              Welcome back, <span className="font-semibold text-white">{user.name}</span>!
            </p>
            <p className="mt-2 text-slate-400">
              You are logged in as{" "}
              <span className="font-semibold capitalize text-sky-400">{user.role}</span>.
            </p>
          </div>
        ) : (
          <div className="mt-10 flex justify-center gap-4">
            <Link
              to="/signup"
              className="rounded-lg bg-sky-500 px-6 py-3 font-medium text-white hover:bg-sky-600 transition"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-slate-700 px-6 py-3 font-medium text-slate-300 hover:border-sky-500 hover:text-sky-400 transition"
            >
              Login
            </Link>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { title: "Browse Movies", desc: "Explore the latest releases." },
            { title: "Choose Showtime", desc: "Pick a time that fits you." },
            { title: "Reserve Seat", desc: "Book your seat instantly." },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
            >
              <h3 className="text-lg font-semibold text-sky-400">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;