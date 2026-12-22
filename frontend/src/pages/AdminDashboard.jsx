import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import MovieForm from "../components/admin/MovieForm";
import ShowForm from "../components/admin/ShowForm";
import SeatPicker3D from "../components/admin/SeatPicker3D";
import { formatAudience } from "../utils/audience";

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("movies");
  const [movies, setMovies] = useState([]);
  const [shows, setShows] = useState([]);
  const [stats, setStats] = useState(null);
  const [totalSeats, setTotalSeats] = useState(0);
  const [courses, setCourses] = useState([]);
  const [selectedShow, setSelectedShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const token = localStorage.getItem("token");

  const loadAll = async () => {
    try {
      const [dashRes, moviesRes, showsRes] = await Promise.all([
        fetch("http://localhost:5000/api/admin/dashboard", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:5000/api/movies", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:5000/api/shows", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const dashData = await dashRes.json();
      const moviesData = await moviesRes.json();
      const showsData = await showsRes.json();
      setStats(dashData.stats);
      setCourses(dashData.courses || []);
      setTotalSeats(showsData.totalSeats || 0);
      setMovies(moviesData.movies || []);
      setShows(showsData.shows || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleSaveSeats = async (seatIds) => {
    if (!selectedShow) return;
    const res = await fetch(
      `http://localhost:5000/api/shows/${selectedShow._id}/seats`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reservedSeats: seatIds }),
      }
    );
    const d = await res.json();
    if (!res.ok) {
      alert(d.message || "Failed to save seats");
      return;
    }
    setSelectedShow(null);
    loadAll();
  };

  const handleDeleteShow = async (show) => {
    const title = show.movie?.title || "this show";
    const dateLabel = new Date(show.date).toLocaleDateString();
    const confirmed = window.confirm(
      `Delete show "${title}" on ${dateLabel} at ${show.time} (${formatAudience(show)})?\n\nThis cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(show._id);
    try {
      const res = await fetch(`http://localhost:5000/api/shows/${show._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || "Failed to delete show");
      loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold">🛠️ Admin Dashboard</h1>
        <p className="mt-2 text-slate-400">Welcome, {user?.name}</p>

        {stats && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Users", value: stats.totalUsers },
              { label: "Students", value: stats.students },
              { label: "Teachers", value: stats.teachers },
              { label: "Movies", value: stats.totalMovies },
              { label: "Shows", value: stats.totalShows },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-center">
                <p className="text-sm text-slate-400">{s.label}</p>
                <p className="mt-1 text-2xl font-bold text-sky-400">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 flex gap-2 border-b border-slate-800">
          {["movies", "shows"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 text-sm font-medium capitalize transition ${
                activeTab === tab
                  ? "border-b-2 border-sky-500 text-sky-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "movies" && (
          <div className="mt-6 space-y-8">
            <MovieForm token={token} onCreated={loadAll} />
            <div>
              <h2 className="text-xl font-semibold text-sky-400">🎬 All Movies</h2>
              {movies.length === 0 ? (
                <p className="mt-4 text-slate-400">No movies yet.</p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {movies.map((movie) => (
                    <div key={movie._id} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                      {movie.posterUrl ? (
                        <img src={movie.posterUrl} alt={movie.title} className="h-48 w-full object-cover" />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-slate-800 text-slate-500">No Poster</div>
                      )}
                      <div className="p-4">
                        <h3 className="text-lg font-semibold text-sky-400">{movie.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-400">{movie.description}</p>
                        {movie.trailerUrl && (
                          <a href={movie.trailerUrl} target="_blank" rel="noreferrer"
                            className="mt-2 inline-block text-sm text-sky-400 hover:underline">
                            ▶ Watch Trailer
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "shows" && (
          <div className="mt-6 space-y-8">
            <ShowForm token={token} movies={movies} courses={courses} onCreated={loadAll} />
            <div>
              <h2 className="text-xl font-semibold text-sky-400">🎭 All Shows</h2>
              {shows.length === 0 ? (
                <p className="mt-4 text-slate-400">No shows yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {shows.map((show) => (
                    <div key={show._id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold text-sky-400">
                            {show.movie?.title || "Unknown Movie"}
                          </h3>
                          <p className="mt-1 text-sm text-slate-400">
                            📅 {new Date(show.date).toLocaleDateString()} · 🕒 {show.time}
                          </p>
                          <p className="mt-1 text-sm text-slate-300">
                            🎯 <span className="font-semibold text-emerald-400">{formatAudience(show)}</span>
                          </p>
                          <p className="mt-1 text-sm text-slate-300">
                            🪑 {show.reservedSeats.length} reserved
                            {totalSeats ? ` · ${totalSeats - show.reservedSeats.length} available / ${totalSeats}` : ""}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedShow(show)}
                            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600"
                          >
                            Manage Seats
                          </button>
                          <button
                            onClick={() => handleDeleteShow(show)}
                            disabled={deletingId === show._id}
                            className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60"
                          >
                            {deletingId === show._id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {selectedShow && (
        <SeatPicker3D
          initialReserved={selectedShow.reservedSeats || []}
          maxSelect={null}
          title={`Reserve Seats · ${selectedShow.movie?.title || "Show"}`}
          onConfirm={handleSaveSeats}
          onCancel={() => setSelectedShow(null)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;