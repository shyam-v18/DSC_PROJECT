// clientt/src/pages/Login.jsx
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { parseEmail } from '../utils/emailParser.js';

const dashFor = (role) =>
  role === 'ADMIN'
    ? '/admin/dashboard'
    : role === 'TEACHER'
    ? '/teacher/dashboard'
    : '/student/dashboard';

export default function Login() {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const parsed = parseEmail(email);

  // If already logged in, bounce to the right dashboard
  if (!loading && user) {
    const target = location.state?.from || dashFor(user.role);
    return <Navigate to={target} replace />;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await login(email, password)
          : await register(email, password);
      const target = location.state?.from || dashFor(u.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-cinema-black py-10">
      <div className="w-full max-w-md p-8 rounded-2xl bg-cinema-surface border border-cinema-border shadow-2xl">
        <h1 className="font-display text-4xl text-gold tracking-widest text-center mb-1">
          COLLEGE MOVIE HALL
        </h1>
        <p className="text-center text-neutral-400 text-sm mb-6">
          {mode === 'login' ? 'Sign in to continue' : 'Create your account'}
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
              Institutional Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="male-cse-shyam@giet.edu"
              className="w-full px-4 py-3 rounded-lg bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
            />
            {parsed && (
              <p className="text-xs text-neutral-500 mt-1">
                Detected: <span className="text-gold">{parsed.role}</span>
                {parsed.branch ? ` · ${parsed.branch}` : ''}
                {parsed.gender ? ` · ${parsed.gender}` : ''}
                {parsed.name ? ` · ${parsed.name}` : ''}
              </p>
            )}
            {email && !parsed && (
              <p className="text-xs text-red-400 mt-1">
                Email does not match an institutional pattern.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              minLength={mode === 'register' ? 8 : undefined}
              className="w-full px-4 py-3 rounded-lg bg-cinema-black border border-cinema-border focus:border-gold outline-none text-white"
            />
            {mode === 'register' && (
              <p className="text-xs text-neutral-500 mt-1">
                Minimum 8 characters.
              </p>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-900 text-red-300 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !parsed || !password}
            className="w-full py-3 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {busy
              ? 'Please wait…'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-neutral-400">
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="text-gold hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already registered?{' '}
              <button
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="text-gold hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-neutral-500 hover:text-gold">
            ← Back to home
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-cinema-border">
          <p className="text-xs text-neutral-500 text-center leading-relaxed">
            Examples:
            <br />
            <code className="text-neutral-300">male-cse-shyam@giet.edu</code> ·{' '}
            <code className="text-neutral-300">female-ece-priya@giet.edu</code>
            <br />
            <code className="text-neutral-300">teacher/rahul@giet.edu</code> ·{' '}
            <code className="text-neutral-300">admin/root@giet.edu</code>
          </p>
        </div>
      </div>
    </div>
  );
}