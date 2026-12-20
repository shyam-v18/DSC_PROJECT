import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shows, setShows] = useState([]);
  const [totalSeats, setTotalSeats] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/teacher/dashboard", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setShows(data.shows || []);
        setTotalSeats(data.totalSeats || 0);
      })
      .catch(() => setShows([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold">👨‍🏫 Teacher Dashboard</h1>
        <p className="mt-2 text-slate-400">Welcome, {user?.name}</p>

        {loading ? (
          <p className="mt-8 text-slate-400">Loading shows...</p>
        ) : shows.length === 0 ? (
          <p className="mt-8 text-slate-400">No shows available yet.</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shows.map((show) => {
              const available = totalSeats - (show.reservedSeats?.length || 0);
              return (
                <div
                  key={show._id}
                  className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
                >
                  {show.movie?.posterUrl ? (
                    <img
                      src={show.movie.posterUrl}
                      alt={show.movie.title}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-slate-800 text-slate-500">
                      No Poster
                    </div>
                  )}
                  <div className="p-5">
                    <h2 className="text-lg font-semibold text-amber-400">
                      {show.movie?.title || "Unknown Movie"}
                    </h2>
                    <p className="mt-2 text-sm text-slate-300">
                      📅 {new Date(show.date).toLocaleDateString()} · 🕒 {show.time}
                    </p>
                    <p className="text-sm text-slate-300">🏷️ {show.batch}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      🪑{" "}
                      <span className={available === 0 ? "text-red-400" : "text-emerald-400"}>
                        {available}
                      </span>{" "}
                      available{totalSeats ? ` / ${totalSeats}` : ""}
                    </p>
                    <button
  onClick={() => navigate(`/booking/${show._id}`)}
  disabled={available === 0}
  className="mt-4 w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
>
  {available === 0 ? "Sold Out" : "🎟️ Book up to 4 Seats"}
</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;