import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Tape, HowItWorks, SeatDemo, Features, FinalCta, Footer } from "../components/LandingSections";

const PAPER = [246, 241, 233];
const AMBER = [255, 194, 71];
const RADIUS = 130;

const Home = () => {
  const { user } = useAuth();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: -9999, y: -9999 };
    let w, h, particles = [], frame = 0, raf, cancelled = false, visible = true;

    // Draw "DSC" on a hidden canvas, then turn its pixels into particles
    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d");
      const size = Math.min(w * 0.3, h * 0.55);
      o.font = `800 ${size}px "Bricolage Grotesque", sans-serif`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillText("DSC", w / 2, h * 0.42);

      const data = o.getImageData(0, 0, w, h).data;
      const step = size > 220 ? 5 : 4;
      particles = [];
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          if (data[(y * w + x) * 4 + 3] > 128) {
            particles.push({
              x: reduce ? x : Math.random() * w,
              y: reduce ? y : Math.random() * h,
              vx: (Math.random() - 0.5) * 8,
              vy: (Math.random() - 0.5) * 8,
              tx: x,
              ty: y,
              s: step - 1.5,
            });
          }
        }
      }
      frame = 0;
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      frame++;
      // Translucent black instead of a full clear leaves motion trails
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(0, 0, w, h);

      // Projector glow under the cursor
      const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 260);
      g.addColorStop(0, "rgba(255,194,71,0.10)");
      g.addColorStop(1, "rgba(255,194,71,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Pull towards the letters gets stronger over time, so they swirl in
      const k = Math.min(0.004 + frame * 0.0004, 0.06);

      for (const p of particles) {
        p.vx += (p.tx - p.x) * k;
        p.vy += (p.ty - p.y) * k;

        if (!reduce) {
          const mx = p.x - mouse.x;
          const my = p.y - mouse.y;
          const d = Math.hypot(mx, my);
          if (d < RADIUS) {
            const f = (1 - d / RADIUS) * 3;
            p.vx += (mx / (d || 1)) * f;
            p.vy += (my / (d || 1)) * f;
          }
        }

        p.vx *= 0.9;
        p.vy *= 0.9;
        p.x += p.vx;
        p.y += p.vy;

        // Fast-moving particles glow amber
        const t = Math.min(1, (Math.abs(p.vx) + Math.abs(p.vy)) / 6);
        const r = PAPER[0] + (AMBER[0] - PAPER[0]) * t;
        const gr = PAPER[1] + (AMBER[1] - PAPER[1]) * t;
        const b = PAPER[2] + (AMBER[2] - PAPER[2]) * t;
        ctx.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
    };

    // Only rebuild when the size really changed (mobile URL bars fire resize while scrolling)
    const onResize = () => {
      if (canvas.clientWidth !== w || canvas.clientHeight !== h) build();
    };
    // Stop drawing while the hero is scrolled out of view
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    const rect = () => canvas.getBoundingClientRect();
    const onMove = (e) => {
      const r = rect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => { mouse.x = mouse.y = -9999; };
    const onDown = (e) => {
      if (reduce) return;
      const r = rect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d = Math.hypot(dx, dy) || 1;
        const power = 28 * Math.max(0, 1 - d / 700) + Math.random() * 6;
        p.vx += (dx / d) * power;
        p.vy += (dy / d) * power;
      }
    };

    // Wait for the display font so the letters are shaped correctly
    document.fonts.load('800 100px "Bricolage Grotesque"').finally(() => {
      if (cancelled) return;
      build();
      tick();
    });

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Thin amber bar under the navbar that fills as you scroll
  const barRef = useRef(null);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollDown = () => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <div
        ref={barRef}
        className="pointer-events-none fixed inset-x-0 top-18 z-30 h-0.5 origin-left bg-marquee"
        style={{ transform: "scaleX(0)" }}
        aria-hidden="true"
      />

      <main className="overflow-x-clip">
        {/* ---------------- Hero ---------------- */}
        <section className="relative h-[calc(100svh-4.5rem)] min-h-[34rem] overflow-hidden bg-black">
          <h1 className="sr-only">DSC</h1>
          <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-b from-transparent to-ink" />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-6 text-center">
            {user && (
              <p className="rise mb-2 text-xl font-semibold" style={{ "--d": "2.6s" }}>
                Welcome back, {user.name}.
              </p>
            )}
            <p className="rise mx-auto max-w-md text-lg text-muted" style={{ "--d": "2.8s" }}>
              Find a movie, pick your showtime and reserve your seat in seconds.
            </p>

            {!user && (
              <div className="rise pointer-events-auto mt-6 flex flex-wrap justify-center gap-3" style={{ "--d": "3.1s" }}>
                <Link to="/signup" className="btn btn-primary">Create account</Link>
                <Link to="/login" className="btn btn-ghost">Log in</Link>
              </div>
            )}

            <p className="rise mt-5 text-xs text-muted/70" style={{ "--d": "3.4s" }}>
              Move your cursor over the title. Click to scatter it.
            </p>

            <button
              type="button"
              onClick={scrollDown}
              className="rise pointer-events-auto mx-auto mt-4 flex flex-col items-center gap-1 text-xs font-semibold uppercase tracking-[0.3em] text-muted transition hover:text-marquee"
              style={{ "--d": "3.7s" }}
            >
              Scroll
              <svg viewBox="0 0 24 24" className="scroll-cue size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>
        </section>

        <Tape />
        <HowItWorks />
        <SeatDemo />
        <Features />
        <FinalCta />
      </main>

      <Footer />
    </>
  );
};

export default Home;