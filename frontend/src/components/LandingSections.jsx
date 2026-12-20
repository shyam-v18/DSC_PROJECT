import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const dashboardFor = (user) =>
  user?.role === "admin"
    ? "/admin/dashboard"
    : user?.role === "teacher"
    ? "/teacher/dashboard"
    : "/student/dashboard";

/* Fades and lifts its children in the first time they scroll into view */
export const Reveal = ({ delay = 0, className = "", children }) => {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) return setShown(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ "--d": `${delay}ms` }} className={`reveal ${shown ? "in" : ""} ${className}`}>
      {children}
    </div>
  );
};

// Moves the spotlight inside a .spot card to the cursor
const spotMove = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

const SectionHead = ({ eyebrow, title, children }) => (
  <Reveal className="mx-auto max-w-2xl text-center">
    <span className="chip">{eyebrow}</span>
    <h2 className="mt-4 text-4xl font-extrabold sm:text-5xl">{title}</h2>
    {children && <p className="mt-4 text-lg text-muted">{children}</p>}
  </Reveal>
);

/* ------------------------------------------------------------------ */
/* Two crossing tapes with scrolling words                             */
/* ------------------------------------------------------------------ */
const WORDS = [
  "Pick a show",
  "Choose your seat",
  "Book in seconds",
  "Shows for your batch",
  "Fair seat limits",
  "Tickets in My Bookings",
];

const Track = ({ reverse }) => (
  <div className={`marquee flex w-max ${reverse ? "rev" : ""}`}>
    {[0, 1].map((copy) => (
      <div key={copy} className="flex shrink-0 items-center">
        {WORDS.map((w) => (
          <span key={w} className="flex items-center gap-6 px-3 font-display text-lg font-bold uppercase tracking-wide">
            {w}
            <span aria-hidden="true">✦</span>
          </span>
        ))}
      </div>
    ))}
  </div>
);

export const Tape = () => (
  <div className="relative h-44 overflow-hidden" aria-hidden="true">
    <div className="tape absolute left-[-10%] top-1/2 w-[120%] -translate-y-1/2 rotate-[1.6deg] border-y border-line bg-panel py-3 text-paper">
      <Track reverse />
    </div>
    <div className="tape absolute left-[-10%] top-1/2 w-[120%] -translate-y-1/2 -rotate-[1.6deg] bg-marquee py-3 text-ink shadow-[0_10px_40px_rgb(255_194_71/.25)]">
      <Track />
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */
const STEPS = [
  {
    n: "01",
    title: "Create your account",
    text: "Join as a student, teacher or admin. Students add their year and course so the right shows find them.",
  },
  {
    n: "02",
    title: "Pick a show",
    text: "Your dashboard lists the screenings for your batch, plus the ones open to everyone.",
  },
  {
    n: "03",
    title: "Choose your seats",
    text: "Tap your seats in the hall, confirm, and your booking waits in My Bookings.",
  },
];

export const HowItWorks = () => (
  <section id="how" className="relative scroll-mt-18 px-4 py-24">
    <div className="aurora left-[-8rem] top-10 size-96 bg-marquee/40" />
    <div className="relative mx-auto max-w-6xl">
      <SectionHead eyebrow="How it works" title="From couch to seat in three steps." />
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 130} className="h-full">
            <div className="card spot h-full p-7" onMouseMove={spotMove}>
              <span className="num font-display text-7xl font-extrabold">{s.n}</span>
              <h3 className="mt-4 text-2xl font-bold">{s.title}</h3>
              <p className="mt-2 text-muted">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/* Interactive seat hall                                               */
/* ------------------------------------------------------------------ */
const ROWS = ["A", "B", "C", "D", "E", "F", "G"];
const COLS = 10;
const LIMIT = 4;
// A fixed pattern, so the same seats are taken on every visit
const isBooked = (r, c) => (r * 7 + c * 13 + r * c) % 5 === 0 || (r + c * 3) % 11 === 0;
const bySeat = (a, b) => a[0].localeCompare(b[0]) || parseInt(a.slice(1)) - parseInt(b.slice(1));

export const SeatDemo = () => {
  const { user } = useAuth();
  const [picked, setPicked] = useState([]);
  const [note, setNote] = useState("");

  const toggle = (id) => {
    if (picked.includes(id)) {
      setPicked(picked.filter((p) => p !== id));
      setNote("");
    } else if (picked.length >= LIMIT) {
      setNote(`That's the limit of ${LIMIT} for this demo. Real shows have a seat limit too, so everyone gets a turn.`);
    } else {
      setPicked([...picked, id]);
      setNote("");
    }
  };

  return (
    <section className="relative overflow-hidden px-4 py-24">
      <div className="aurora right-[-8rem] top-24 size-[28rem] bg-[#7a4dff]/40" />
      <div className="relative mx-auto max-w-6xl">
        <SectionHead eyebrow="Try it" title="Pick a seat. Right here.">
          This is a demo hall. Tap the seats you like and watch your ticket fill up.
        </SectionHead>

        <div className="mt-14 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
          <Reveal>
            <div className="card px-3 pb-8 pt-10 sm:px-8">
              <div className="relative mx-auto w-fit">
                <div className="beam pointer-events-none absolute inset-x-[-6%] top-6 bottom-0" aria-hidden="true" />
                <div className="relative mx-auto mb-8 h-8 w-[92%] rounded-t-[50%] border-t-4 border-marquee bg-gradient-to-b from-marquee/30 to-transparent shadow-[0_-14px_40px_rgb(255_194_71/.45)]">
                  <span className="absolute inset-x-0 top-1 text-center text-[10px] font-semibold uppercase tracking-[0.4em] text-marquee/80">
                    Screen
                  </span>
                </div>

                <div style={{ perspective: "900px" }}>
                  <div className="relative space-y-1.5 sm:space-y-2" style={{ transform: "rotateX(16deg)", transformOrigin: "50% 100%" }}>
                    {ROWS.map((row, r) => (
                      <div key={row} className="flex items-center justify-center gap-1.5 sm:gap-2">
                        <span className="w-4 text-xs text-muted">{row}</span>
                        {Array.from({ length: COLS }, (_, c) => {
                          const id = `${row}${c + 1}`;
                          const booked = isBooked(r, c);
                          const on = picked.includes(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              disabled={booked}
                              aria-pressed={on}
                              aria-label={`Seat ${id}, ${booked ? "booked" : on ? "selected" : "available"}`}
                              onClick={() => toggle(id)}
                              className={`size-6 rounded-b-sm rounded-t-lg border transition sm:size-8 ${
                                booked
                                  ? "cursor-not-allowed border-line bg-line/60"
                                  : on
                                  ? "seat-pop border-marquee bg-marquee shadow-[0_0_18px_rgb(255_194_71/.7)]"
                                  : "border-muted/50 hover:border-marquee hover:bg-marquee/25"
                              } ${c === 4 ? "mr-3 sm:mr-5" : ""}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
                <span className="flex items-center gap-2"><i className="size-4 rounded-t-md border border-muted/50" /> Free</span>
                <span className="flex items-center gap-2"><i className="size-4 rounded-t-md border border-marquee bg-marquee" /> Yours</span>
                <span className="flex items-center gap-2"><i className="size-4 rounded-t-md border border-line bg-line/60" /> Booked</span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={150}>
            <aside className="card p-6" aria-live="polite">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">Your ticket</p>
              <h3 className="mt-1 text-2xl font-extrabold">Movie Night</h3>

              <div className="mt-5 flex min-h-16 flex-wrap content-start gap-2">
                {picked.length ? (
                  [...picked].sort(bySeat).map((id) => (
                    <span key={id} className="chip seat-pop text-sm">{id}</span>
                  ))
                ) : (
                  <p className="text-sm text-muted">Tap a seat to start.</p>
                )}
              </div>

              <div className="my-5 border-t-2 border-dashed border-line" />

              <div className="flex justify-between text-sm">
                <span className="text-muted">Seats</span>
                <span className="font-semibold">{picked.length} / {LIMIT}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-marquee transition-all duration-500"
                  style={{ width: `${(picked.length / LIMIT) * 100}%` }}
                />
              </div>
              {note && <p className="mt-3 text-sm text-danger">{note}</p>}

              <Link to={user ? dashboardFor(user) : "/signup"} className="btn btn-primary mt-6 w-full">
                {user ? "Open dashboard" : "Sign up to book"}
              </Link>
              <p className="mt-3 text-center text-xs text-muted">
                Demo only. Real shows and limits live in your dashboard.
              </p>
            </aside>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Feature cards                                                       */
/* ------------------------------------------------------------------ */
const BATCHES = ["1st Year BCA", "2nd Year BBA", "3rd Year BTech", "All Batches"];

const BatchChips = () => {
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setOn((v) => (v + 1) % BATCHES.length), 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
      {BATCHES.map((b, i) => (
        <span
          key={b}
          className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-all duration-500 ${
            i === on
              ? "scale-105 border-marquee bg-marquee text-ink shadow-[0_0_24px_rgb(255_194_71/.45)]"
              : "border-line text-muted"
          }`}
        >
          {b}
        </span>
      ))}
    </div>
  );
};

const Pips = () => (
  <div className="mt-6 flex gap-3" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <span key={i} className="pip size-7 rounded-full border-2 border-marquee" style={{ "--i": i }} />
    ))}
  </div>
);

const MiniSeats = () => (
  <div className="mt-6 grid grid-cols-6 gap-1.5" aria-hidden="true">
    {Array.from({ length: 18 }, (_, i) => (
      <span
        key={i}
        className={`h-5 rounded-b-sm rounded-t-md border ${
          i === 8 ? "bob border-marquee bg-marquee shadow-[0_0_16px_rgb(255_194_71/.7)]" : i % 5 === 0 ? "border-line bg-line/60" : "border-muted/40"
        }`}
      />
    ))}
  </div>
);

const Roles = () => (
  <div className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
    {["Student", "Teacher", "Admin"].map((r, i) => (
      <span key={r} className="bob chip text-sm" style={{ animationDelay: `${i * 0.4}s` }}>{r}</span>
    ))}
  </div>
);

const MiniTicket = () => (
  <div className="bob mt-6 flex w-fit overflow-hidden rounded-lg bg-marquee text-ink" aria-hidden="true">
    <div className="px-4 py-2">
      <p className="text-[10px] font-bold uppercase tracking-widest">Admit one</p>
      <p className="font-display text-xl font-extrabold leading-none">C5</p>
    </div>
    <div className="flex items-center border-l-2 border-dashed border-ink/40 px-3 text-[10px] font-bold [writing-mode:vertical-rl]">DSC</div>
  </div>
);

const FEATURES = [
  {
    span: "md:col-span-4",
    title: "Shows made for your batch",
    text: "Students see the screenings for their own year and course, plus the ones open to everybody. No scrolling past shows that aren't yours.",
    visual: <BatchChips />,
  },
  {
    span: "md:col-span-2",
    title: "Fair seat limits",
    text: "Every booking counts toward a seat limit, so nobody takes the whole row.",
    visual: <Pips />,
  },
  {
    span: "md:col-span-2",
    title: "Tap the exact seat",
    text: "Open a show, see the hall, and choose where you sit.",
    visual: <MiniSeats />,
  },
  {
    span: "md:col-span-2",
    title: "Three roles, one app",
    text: "Students and teachers book seats. Admins add the movies and shows.",
    visual: <Roles />,
  },
  {
    span: "md:col-span-2",
    title: "Tickets on tap",
    text: "Every booking waits in My Bookings, ready when you are.",
    visual: <MiniTicket />,
  },
];

export const Features = () => (
  <section className="relative px-4 py-24">
    <div className="relative mx-auto max-w-6xl">
      <SectionHead eyebrow="Why DSC" title="Everything a movie night needs." />
      <div className="mt-14 grid gap-5 md:grid-cols-6">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 3) * 110} className={`h-full ${f.span}`}>
            <div className="card spot h-full p-7" onMouseMove={spotMove}>
              <h3 className="text-2xl font-bold">{f.title}</h3>
              <p className="mt-2 text-muted">{f.text}</p>
              {f.visual}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */
/* Closing call to action, shaped like a ticket                        */
/* ------------------------------------------------------------------ */
export const FinalCta = () => {
  const { user } = useAuth();
  return (
    <section className="relative overflow-hidden px-4 pb-28 pt-12">
      <div className="aurora left-1/2 top-0 size-[32rem] -translate-x-1/2 bg-marquee/40" />
      <Reveal className="relative mx-auto max-w-4xl">
        <div className="ticket grid bg-marquee text-ink md:grid-cols-[1fr_auto]">
          <div className="p-8 sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.3em]">Tonight's show</p>
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight sm:text-6xl">
              Your seat is waiting.
            </h2>
            <p className="mt-4 max-w-md text-lg font-medium text-ink/75">
              {user
                ? `Welcome back, ${user.name}. Jump into your dashboard and pick a show.`
                : "Create an account in a minute and book your first show."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link to={dashboardFor(user)} className="btn bg-ink text-paper hover:brightness-125">Open dashboard</Link>
              ) : (
                <>
                  <Link to="/signup" className="btn bg-ink text-paper hover:brightness-125">Create account</Link>
                  <Link to="/login" className="btn border border-ink/40 hover:bg-ink/10">Log in</Link>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center justify-center border-t-2 border-dashed border-ink/40 px-8 py-4 text-sm font-extrabold uppercase tracking-[0.4em] md:border-l-2 md:border-t-0 md:px-6 md:[writing-mode:vertical-rl] md:rotate-180">
            Admit one
          </div>
        </div>
      </Reveal>
    </section>
  );
};

export const Footer = () => (
  <footer className="border-t border-line px-4 py-8">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span className="font-display text-lg font-extrabold text-paper">
        DSC<span className="text-marquee">.</span>
      </span>
      <span>Pick a show. Pick a seat. Press play.</span>
    </div>
  </footer>
);