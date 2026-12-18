import { useState } from "react";

const ROWS = ["A", "B", "C", "D", "E"];
const TAKEN = ["A3", "A4", "B7", "C5", "C6", "E1", "E2"];

// Demo only: not connected to the backend yet
const SeatPreview = () => {
  const [picked, setPicked] = useState(["D4", "D5"]);
  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((s) => s !== id) : [...p, id]));

  return (
    <div className="fade-up rounded-3xl border border-line bg-panel p-6" style={{ "--d": "400ms" }}>
      <div className="beam mx-auto h-8 w-4/5 rounded-t-[50%] border-t-4 border-marquee" />
      <p className="-mt-3 mb-5 text-center text-xs text-muted">Screen</p>

      <div className="space-y-2">
        {ROWS.map((row, r) => (
          <div key={row} className="grid grid-cols-8 gap-2">
            {Array.from({ length: 8 }, (_, i) => {
              const id = `${row}${i + 1}`;
              const taken = TAKEN.includes(id);
              const on = picked.includes(id);
              return (
                <button
                  key={id}
                  disabled={taken}
                  onClick={() => toggle(id)}
                  aria-label={`Seat ${id}${taken ? ", taken" : ""}`}
                  aria-pressed={on}
                  style={{ "--n": r * 8 + i }}
                  className={`seat-in aspect-square rounded-t-lg rounded-b-sm transition-colors ${
                    taken
                      ? "bg-line/40"
                      : on
                      ? "seat-on bg-marquee"
                      : "border border-muted/50 hover:border-marquee"
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-5 border-t-2 border-dashed border-line pt-4 text-sm">
        <p className="text-muted">Try picking seats (preview)</p>
        <p className="font-semibold">{picked.length ? picked.join(", ") : "No seats selected"}</p>
      </div>
    </div>
  );
};

export default SeatPreview;