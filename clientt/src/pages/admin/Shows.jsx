
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { showService } from '../../services/showService.js';
import { movieService } from '../../services/movieService.js';
import { formatDate, todayISO } from '../../utils/showDate.js';

const BRANCHES = (
  import.meta.env.VITE_ALLOWED_BRANCHES || 'CSE,ECE,ME,CE,EE,IT'
)
  .split(',')
  .map((b) => b.trim().toUpperCase())
  .filter(Boolean);

const emptyForm = {
  movieId: '',
  date: todayISO(),
  startTime: '10:00',
  endTime: '12:30',
  allowedGenders: [],
  allowedBranches: [],
  teacherAllowed: false,
  published: false,
  seatConfiguration: {
    rows: 'A,B,C,D,E',
    seatsPerRow: 8,
  },
};

function Toggle({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm text-neutral-300 select-none">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-gold w-4 h-4"
      />
      {label}
    </label>
  );
}

function Chips({ options, value, onChange, allLabel }) {
  const isAll = value.length === 0;

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onChange([])}
        className={`px-3 py-1 rounded text-xs border ${
          isAll
            ? 'bg-gold text-black border-gold font-semibold'
            : 'bg-cinema-black text-neutral-300 border-cinema-border hover:border-gold'
        }`}
      >
        {allLabel}
      </button>

      {options.map((opt) => {
        const on = value.includes(opt);

        return (
          <button
            key={opt}
            type="button"
            onClick={() =>
              onChange(
                on
                  ? value.filter((v) => v !== opt)
                  : [...value, opt]
              )
            }
            className={`px-3 py-1 rounded text-xs border ${
              on
                ? 'bg-gold text-black border-gold font-semibold'
                : 'bg-cinema-black text-neutral-300 border-cinema-border hover:border-gold'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export default function AdminShows() {
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);

    try {
      const [showsRes, moviesRes] = await Promise.all([
        showService.list(),
        movieService.list(),
      ]);

      setShows(showsRes.shows);
      setMovies(moviesRes.movies);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const movieById = useMemo(() => {
    const map = {};

    for (const m of movies) {
      map[m.id] = m;
    }

    return map;
  }, [movies]);

  const openCreate = () => {
    setEditing({});

    setForm({
      ...emptyForm,
      movieId: movies[0]?.id || '',
      date: todayISO(),
      seatConfiguration: {
        rows: 'A,B,C,D,E',
        seatsPerRow: 8,
      },
    });

    setError('');
  };

  const openEdit = (s) => {
    setEditing({ id: s.id });

    setForm({
      movieId: s.movieId,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      allowedGenders: s.allowedGenders || [],
      allowedBranches: s.allowedBranches || [],
      teacherAllowed: s.teacherAllowed,
      published: s.published,
      seatConfiguration: s.seatConfiguration || {
        rows: 'A,B,C,D,E',
        seatsPerRow: 8,
      },
    });

    setError('');
  };

  const close = () => setEditing(null);

  const onSubmit = async (e) => {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      const payload = { ...form };

      if (!editing.id) {
        const rows = form.seatConfiguration.rows
          .split(',')
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean);

        const seatsPerRow = Number(
          form.seatConfiguration.seatsPerRow
        );

        if (rows.length === 0) {
          throw new Error('Please enter at least one seat row');
        }

        if (
          !Number.isInteger(seatsPerRow) ||
          seatsPerRow < 1 ||
          seatsPerRow > 50
        ) {
          throw new Error('Seats per row must be between 1 and 50');
        }

        if (new Set(rows).size !== rows.length) {
          throw new Error('Duplicate row names are not allowed');
        }

        payload.seatConfiguration = {
          rows,
          seatsPerRow,
        };
      } else {
        delete payload.seatConfiguration;
      }

      if (editing.id) {
        await showService.update(editing.id, payload);
      } else {
        await showService.create(payload);
      }

      await load();
      close();
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          err.message ||
          'Save failed'
      );
    } finally {
      setBusy(false);
    }
  };

  const onPublish = async (id) => {
    try {
      await showService.publish(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Publish failed');
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this show?')) return;

    try {
      await showService.remove(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="min-h-screen bg-cinema-black p-6 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap justify-between items-center mb-8 gap-3">
          <div>
            <h1 className="font-display text-3xl md:text-4xl text-gold tracking-wider">
              SHOWS
            </h1>

            <p className="text-neutral-500 text-sm mt-1">
              Create multiple shows per movie. Students/teachers only see
              published, eligible shows.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              to="/admin/dashboard"
              className="text-sm text-neutral-400 hover:text-gold self-center"
            >
              ← Dashboard
            </Link>

            <button
              onClick={openCreate}
              disabled={movies.length === 0}
              className="px-5 py-2 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft transition disabled:opacity-40"
            >
              + Add Show
            </button>
          </div>
        </div>

        {/* No movies warning */}
        {movies.length === 0 && (
          <div className="mb-4 p-3 rounded bg-yellow-950/40 border border-yellow-900 text-yellow-300 text-sm">
            Create at least one movie first —{' '}
            <Link to="/admin/movies" className="underline">
              go to Movies
            </Link>.
          </div>
        )}

        {/* Error */}
        {error && !editing && (
          <div className="mb-4 p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Loading and shows list */}
        {loading ? (
          <p className="text-neutral-500">Loading…</p>
        ) : shows.length === 0 ? (
          <div className="p-10 rounded-xl bg-cinema-surface border border-cinema-border text-neutral-400 text-center">
            No shows yet.
          </div>
        ) : (
          <div className="space-y-3">
            {shows.map((s) => {
              const movie = movieById[s.movieId];

              return (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-cinema-surface border border-cinema-border flex flex-col md:flex-row gap-4"
                >
                  <div className="md:w-32 shrink-0">
                    {movie?.posterUrl ? (
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="w-full h-32 md:h-24 object-cover rounded"
                      />
                    ) : (
                      <div className="w-full h-24 bg-neutral-900 rounded" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-white">
                        {movie?.title || 'Unknown movie'}
                      </h3>

                      {s.published ? (
                        <span className="px-2 py-0.5 rounded text-xs bg-green-900/40 text-green-300">
                          PUBLISHED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-xs bg-neutral-800 text-neutral-400">
                          DRAFT
                        </span>
                      )}
                    </div>

                    <p className="text-gold text-sm mt-1">
                      {formatDate(s.date)} · {s.startTime} – {s.endTime}
                    </p>

                    <p className="text-neutral-500 text-xs mt-2">
                      Genders:{' '}
                      {s.allowedGenders.length === 0
                        ? 'All'
                        : s.allowedGenders.join(', ')}
                      {' · '}
                      Branches:{' '}
                      {s.allowedBranches.length === 0
                        ? 'All'
                        : s.allowedBranches.join(', ')}
                      {' · '}
                      Teachers: {s.teacherAllowed ? 'Yes' : 'No'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 md:self-center">
                    {!s.published && (
                      <button
                        onClick={() => onPublish(s.id)}
                        className="px-3 py-1 rounded bg-green-900/40 text-green-300 hover:bg-green-900/60 text-sm"
                      >
                        Publish
                      </button>
                    )}

                    <button
                      onClick={() => openEdit(s)}
                      className="px-3 py-1 rounded bg-neutral-800 text-neutral-200 hover:bg-neutral-700 text-sm"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => onDelete(s.id)}
                      className="px-3 py-1 rounded bg-red-950/60 text-red-300 hover:bg-red-900/60 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Show Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={onSubmit}
            className="w-full max-w-lg bg-cinema-surface border border-cinema-border rounded-2xl p-6 space-y-4 shadow-2xl my-8"
          >
            <h2 className="font-display text-2xl text-gold tracking-wider">
              {editing.id ? 'EDIT SHOW' : 'NEW SHOW'}
            </h2>

            {/* Movie */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                Movie
              </label>

              <select
                value={form.movieId}
                onChange={(e) =>
                  setForm({ ...form, movieId: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
              >
                <option value="" disabled>
                  Select movie
                </option>

                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                    {m.active ? ' (active)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                  Date
                </label>

                <input
                  type="date"
                  value={form.date}
                  min={todayISO()}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                  Start
                </label>

                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({ ...form, startTime: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                  End
                </label>

                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
                />
              </div>
            </div>

            {/* Seat Configuration - Create only */}
            {!editing.id && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                    Rows (comma separated)
                  </label>

                  <input
                    value={form.seatConfiguration.rows}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        seatConfiguration: {
                          ...form.seatConfiguration,
                          rows: e.target.value,
                        },
                      })
                    }
                    placeholder="A,B,C,D,E"
                    required
                    className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                    Seats per row
                  </label>

                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.seatConfiguration.seatsPerRow}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        seatConfiguration: {
                          ...form.seatConfiguration,
                          seatsPerRow: e.target.value,
                        },
                      })
                    }
                    required
                    className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
                  />
                </div>

                <p className="text-neutral-600 text-xs sm:col-span-2">
                  Seat layout is frozen after saving. To change it later,
                  delete and recreate the show.
                </p>

                <p className="text-gold text-xs sm:col-span-2">
                  Total seats: {
                    form.seatConfiguration.rows
                      .split(',')
                      .filter((r) => r.trim()).length *
                    (Number(form.seatConfiguration.seatsPerRow) || 0)
                  }
                </p>
              </div>
            )}

            {/* Allowed Genders */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2">
                Allowed Genders
              </label>

              <Chips
                options={['MALE', 'FEMALE']}
                value={form.allowedGenders}
                onChange={(v) =>
                  setForm({ ...form, allowedGenders: v })
                }
                allLabel="All Genders"
              />
            </div>

            {/* Allowed Branches */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2">
                Allowed Branches
              </label>

              <Chips
                options={BRANCHES}
                value={form.allowedBranches}
                onChange={(v) =>
                  setForm({ ...form, allowedBranches: v })
                }
                allLabel="All Branches"
              />
            </div>

            {/* Permissions */}
            <div className="space-y-2">
              <Toggle
                label="Allow Teachers"
                value={form.teacherAllowed}
                onChange={(v) =>
                  setForm({ ...form, teacherAllowed: v })
                }
              />

              <Toggle
                label="Publish immediately"
                value={form.published}
                onChange={(v) =>
                  setForm({ ...form, published: v })
                }
              />
            </div>

            {/* Error */}
            {error && (
              <div className="p-2 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={close}
                disabled={busy}
                className="px-4 py-2 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded bg-gold text-black font-semibold hover:bg-gold-soft disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
