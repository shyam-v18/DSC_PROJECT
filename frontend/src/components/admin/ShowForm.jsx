import { useState } from "react";
import { YEAR_OPTIONS, COMMON_COURSES } from "../../utils/audience";

const ShowForm = ({ token, movies, courses = [], onCreated }) => {
  const [form, setForm] = useState({
    movie: "",
    date: "",
    time: "10:00 AM",
    audiences: [], // array of "boys" | "girls" | "teachers"
    years: [],
    courses: [],
  });
  const [courseInput, setCourseInput] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  const allCourses = [...new Set([...COMMON_COURSES, ...courses])];
  const boysSelected = form.audiences.includes("boys");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const toggleAudience = (key) => {
    setForm((f) => {
      const has = f.audiences.includes(key);
      const audiences = has
        ? f.audiences.filter((a) => a !== key)
        : [...f.audiences, key];
      // clear years/courses when boys is unchecked
      const clearBC = has && key === "boys";
      return {
        ...f,
        audiences,
        years: clearBC ? [] : f.years,
        courses: clearBC ? [] : f.courses,
      };
    });
  };

  const toggleYear = (y) => {
    setForm((f) => ({
      ...f,
      years: f.years.includes(y) ? f.years.filter((x) => x !== y) : [...f.years, y],
    }));
  };

  const addCourse = (c) => {
    const trimmed = c.trim();
    if (!trimmed) return;
    if (form.courses.includes(trimmed)) {
      setCourseInput("");
      return;
    }
    setForm((f) => ({ ...f, courses: [...f.courses, trimmed] }));
    setCourseInput("");
  };

  const removeCourse = (c) => {
    setForm((f) => ({ ...f, courses: f.courses.filter((x) => x !== c) }));
  };

  const handleCourseKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCourse(courseInput);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (form.audiences.length === 0) {
      setMessage({ type: "error", text: "Pick at least one audience (Boys, Girls or Teachers)" });
      return;
    }
    if (boysSelected) {
      if (form.years.length === 0) {
        setMessage({ type: "error", text: "Boys shows need at least one year" });
        return;
      }
      if (form.courses.length === 0) {
        setMessage({ type: "error", text: "Boys shows need at least one course" });
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        movie: form.movie,
        date: form.date,
        time: form.time,
        audiences: form.audiences,
        years: boysSelected ? form.years : [],
        courses: boysSelected ? form.courses : [],
      };
      const res = await fetch("http://localhost:5000/api/shows", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || "Failed to create show");
      setMessage({ type: "success", text: "Show created!" });
      setForm({
        movie: "",
        date: "",
        time: "10:00 AM",
        audiences: [],
        years: [],
        courses: [],
      });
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

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {/* row 1: movie, date, time */}
        <div className="grid gap-4 sm:grid-cols-3">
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
        </div>

        {/* row 2: audience checkboxes */}
        <div>
          <label className="mb-2 block text-sm text-slate-300">
            Who is this show for?{" "}
            <span className="text-xs text-slate-500">(pick one or more)</span>
          </label>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { key: "boys", label: "👨 Boys", sub: "Year + Course filter" },
              { key: "girls", label: "👩 All Girls", sub: "Every girl student" },
              { key: "teachers", label: "👨‍🏫 All Teachers", sub: "Every teacher" },
            ].map((opt) => {
              const active = form.audiences.includes(opt.key);
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggleAudience(opt.key)}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-sky-500 bg-sky-500/10"
                      : "border-slate-700 bg-slate-950 hover:border-slate-500"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      active
                        ? "border-sky-500 bg-sky-500 text-white"
                        : "border-slate-600"
                    }`}
                  >
                    {active && (
                      <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current">
                        <path d="M10 3L4.5 8.5 2 6" stroke="currentColor" strokeWidth="2" fill="none" />
                      </svg>
                    )}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400">{opt.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* row 3: boys year+course selector (only when boys is checked) */}
        {boysSelected && (
          <div className="grid gap-4 rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 lg:grid-cols-2">
            {/* Years multi-select */}
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Years{" "}
                <span className="text-xs text-slate-500">(pick one or more)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {YEAR_OPTIONS.map(({ value, label }) => {
                  const active = form.years.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => toggleYear(value)}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                        active
                          ? "border-sky-500 bg-sky-500/20 text-sky-300"
                          : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {active ? "✓ " : ""}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Courses multi-select */}
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Courses{" "}
                <span className="text-xs text-slate-500">(add one or more)</span>
              </label>

              {form.courses.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {form.courses.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-sm text-sky-300"
                    >
                      {c}
                      <button
                        type="button"
                        onClick={() => removeCourse(c)}
                        className="text-sky-400 hover:text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={courseInput}
                  onChange={(e) => setCourseInput(e.target.value)}
                  onKeyDown={handleCourseKeyDown}
                  list="show-course-list"
                  placeholder="Type course and press Enter"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => addCourse(courseInput)}
                  className="rounded-lg bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
                >
                  Add
                </button>
              </div>
              <datalist id="show-course-list">
                {allCourses.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>
        )}

        {/* summary preview */}
        {form.audiences.length > 0 && (
          <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-300">
            <span className="text-slate-500">Preview:</span>{" "}
            <span className="font-medium text-emerald-400">
              {[
                boysSelected ? "Boys (year + course)" : null,
                form.audiences.includes("girls") ? "All Girls" : null,
                form.audiences.includes("teachers") ? "All Teachers" : null,
              ]
                .filter(Boolean)
                .join("  +  ")}
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-sky-500 px-6 py-2.5 font-medium text-white hover:bg-sky-600 disabled:opacity-60"
        >
          {loading ? "Creating..." : "Create Show"}
        </button>
      </form>
    </div>
  );
};

export default ShowForm;