import { useState } from "react";
import { ALL_BATCHES } from "../../utils/batch";

const ShowForm = ({ token, movies, yearCourseCombos = [], onCreated }) => {
  const [form, setForm] = useState({
    movie: "",
    date: "",
    time: "10:00 AM",
    batch: ALL_BATCHES,
  });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/shows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || "Failed to create show");
      setMessage({ type: "success", text: "Show created!" });
      setForm({ movie: "", date: "", time: "10:00 AM", batch: ALL_BATCHES });
      onCreated();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  if (movies.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <p className="text-slate-400">Add a movie first to create shows.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
      <h2 className="text-xl font-semibold text-sky-400">➕ Create Show</h2>

      {message.text && (
        <div
          className={`mt-3 rounded-lg px-4 py-2 text-sm ${
            message.type === "error"
              ? "bg-red-500/10 text-red-400"
              : "bg-emerald-500/10 text-emerald-400"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <select
          name="movie"
          value={form.movie}
          onChange={handleChange}
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white outline-none focus:border-sky-500"
        >
          <option value="">Select Movie</option>
          {movies.map((m) => (
            <option key={m._id} value={m._id}>
              {m.title}
            </option>
          ))}
        </select>

        <input
          name="date"
          type="date"
          value={form.date}
          onChange={handleChange}
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white outline-none focus:border-sky-500"
        />

        <input
          name="time"
          value={form.time}
          onChange={handleChange}
          placeholder="e.g. 10:00 AM"
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white outline-none focus:border-sky-500"
        />

        <div>
          <input
            name="batch"
            value={form.batch}
            onChange={handleChange}
            list="batch-options"
            placeholder="All Batches or e.g. 2nd Year BCA"
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white outline-none focus:border-sky-500"
          />
          <datalist id="batch-options">
            <option value={ALL_BATCHES} />
            {yearCourseCombos.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <p className="mt-1 text-xs text-slate-500">
            Pick an existing student batch, or type a custom one. Use{" "}
            <span className="text-sky-400">{ALL_BATCHES}</span> to show it to everyone.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-sky-500 px-6 py-2 font-medium text-white hover:bg-sky-600 disabled:opacity-60 lg:col-span-4"
        >
          {loading ? "Creating..." : "Create Show"}
        </button>
      </form>
    </div>
  );
};

export default ShowForm;