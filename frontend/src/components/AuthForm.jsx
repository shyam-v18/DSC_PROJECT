import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

export const Field = ({ label, ...props }) => (
  <label className="block text-sm font-medium">
    {label}
    <input className="input" required {...props} />
  </label>
);

export const SelectField = ({ label, children, ...props }) => (
  <label className="block text-sm font-medium">
    {label}
    <select className="input" {...props}>{children}</select>
  </label>
);

// Popup shell shared by Login and Signup. It floats over the landing page.
const AuthForm = ({ title, subtitle, action, busyText, onSubmit, footer, children }) => {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);

  // Play the exit animation first, then go back to the landing page
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => navigate("/"), 220);
  };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closing]);

  useEffect(() => {
    cardRef.current?.querySelector("input")?.focus({ preventScroll: true });
    // Landing page scrolls now, so freeze it while the popup is open
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSubmit();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`modal-backdrop fixed inset-0 z-40 overflow-y-auto ${closing ? "backdrop-out" : "backdrop-in"}`}>
      <div
        className="flex min-h-full items-center justify-center px-4 pb-8 pt-24"
        onMouseDown={(e) => e.target === e.currentTarget && close()}
      >
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-title"
          style={{ perspective: "800px" }}
          className={`relative w-full max-w-md overflow-hidden rounded-3xl border border-line bg-panel p-8 shadow-2xl ${closing ? "pop-out" : "pop-in"}`}
        >
          <span className="modal-sweep" aria-hidden="true" />

          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-muted transition hover:bg-line/60 hover:text-paper"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <div className="stagger">
            <div>
              <span className="chip">DSC</span>
              <h1 id="auth-title" className="mt-3 text-3xl font-extrabold">{title}</h1>
              <p className="mt-1 text-muted">{subtitle}</p>
            </div>

            {error && (
              <p role="alert" className="mt-5 rounded-lg border border-danger/40 bg-danger/10 px-4 py-2 text-sm text-danger">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="stagger mt-6 space-y-4" style={{ "--base": ".35s" }}>
              {children}
              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                {busy ? busyText : action}
              </button>
            </form>

            <p className="mt-6 border-t-2 border-dashed border-line pt-5 text-center text-sm text-muted">
              {footer}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthForm;