import { useState } from "react";
import { useNavigate } from "react-router-dom";

export const Field = ({ label, ...props }) => (
  <label className="block text-sm font-medium">
    {label}
    <input className="input" required {...props} />
  </label>
);

// Shared layout and submit logic for Login and Signup
const AuthForm = ({ title, subtitle, action, busyText, onSubmit, footer, children }) => {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSubmit();
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-4.5rem)] place-items-center px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-panel p-8">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mt-1 text-muted">{subtitle}</p>

        {error && (
          <p role="alert" className="mt-5 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {children}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? busyText : action}
          </button>
        </form>

        <p className="mt-6 border-t-2 border-dashed border-line pt-5 text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
};

export default AuthForm;