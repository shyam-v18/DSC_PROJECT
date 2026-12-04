// clientt/src/pages/admin/Movies.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { movieService } from '../../services/movieService.js';

const emptyForm = {
  title: '',
  posterUrl: '',
  trailerUrl: '',
  description: '',
  active: false,
};

export default function AdminMovies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | {} | { id }
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { movies } = await movieService.list();
      setMovies(movies);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load movies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing({});
    setForm(emptyForm);
    setError('');
  };

  const openEdit = (m) => {
    setEditing({ id: m.id });
    setForm({
      title: m.title,
      posterUrl: m.posterUrl,
      trailerUrl: m.trailerUrl || '',
      description: m.description || '',
      active: m.active,
    });
    setError('');
  };

  const close = () => setEditing(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (editing.id) {
        await movieService.update(editing.id, form);
      } else {
        await movieService.create(form);
      }
      await load();
      close();
    } catch (err) {
      const msg =
        err.response?.data?.errors?.[0]?.msg ||
        err.response?.data?.message ||
        'Save failed';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this movie?')) return;
    try {
      await movieService.remove(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const onActivate = async (id) => {
    try {
      await movieService.update(id, { active: true });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Activate failed');
    }
  };

  return (
    <div className="min-h-screen bg-cinema-black p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap justify-between items-center mb-8 gap-3">
          <div>
            <h1 className="font-display text-3xl md:text-4xl text-gold tracking-wider">
              MOVIES
            </h1>
            <p className="text-neutral-500 text-sm mt-1">
              Only one movie can be active on the landing page at a time.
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
              className="px-5 py-2 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft transition"
            >
              + Add Movie
            </button>
          </div>
        </div>

        {error && !editing && (
          <div className="mb-4 p-3 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-neutral-500">Loading…</p>
        ) : movies.length === 0 ? (
          <div className="p-10 rounded-xl bg-cinema-surface border border-cinema-border text-neutral-400 text-center">
            No movies yet. Click{' '}
            <span className="text-gold font-semibold">Add Movie</span> to create
            one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {movies.map((m) => (
              <div
                key={m.id}
                className="rounded-xl overflow-hidden bg-cinema-surface border border-cinema-border flex flex-col"
              >
                <div className="relative aspect-video bg-neutral-900">
                  {m.posterUrl && (
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  {m.active && (
                    <span className="absolute top-2 left-2 px-2 py-1 rounded text-xs bg-gold text-black font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-display text-xl text-white">{m.title}</h3>
                  <p className="text-neutral-500 text-sm line-clamp-2 mt-1 flex-1">
                    {m.description || 'No description'}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-4 text-sm">
                    {!m.active && (
                      <button
                        onClick={() => onActivate(m.id)}
                        className="px-3 py-1 rounded bg-gold/20 text-gold hover:bg-gold/30"
                      >
                        Activate
                      </button>
                    )}
                    <button
                      onClick={() => openEdit(m)}
                      className="px-3 py-1 rounded bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete(m.id)}
                      className="px-3 py-1 rounded bg-red-950/60 text-red-300 hover:bg-red-900/60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={onSubmit}
            className="w-full max-w-lg bg-cinema-surface border border-cinema-border rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-2xl text-gold tracking-wider">
              {editing.id ? 'EDIT MOVIE' : 'NEW MOVIE'}
            </h2>

            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                Title
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                Poster URL
              </label>
              <input
                type="url"
                value={form.posterUrl}
                onChange={(e) =>
                  setForm({ ...form, posterUrl: e.target.value })
                }
                required
                placeholder="https://…"
                className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                Trailer URL <span className="text-neutral-600">(optional)</span>
              </label>
              <input
                type="url"
                value={form.trailerUrl}
                onChange={(e) =>
                  setForm({ ...form, trailerUrl: e.target.value })
                }
                placeholder="YouTube or MP4 URL"
                className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 rounded bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white resize-none"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-neutral-300 select-none">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) =>
                  setForm({ ...form, active: e.target.checked })
                }
                className="accent-gold w-4 h-4"
              />
              Set as active movie on landing page
            </label>

            {error && (
              <div className="p-2 rounded bg-red-950/40 border border-red-900 text-red-300 text-sm">
                {error}
              </div>
            )}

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