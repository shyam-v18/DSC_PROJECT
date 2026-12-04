// clientt/src/components/SeatGrid.jsx
import Seat from './Seat.jsx';

function Legend() {
  const items = [
    { label: 'Available', cls: 'bg-seat-available' },
    { label: 'Selected', cls: 'bg-seat-selected' },
    { label: 'Booked', cls: 'bg-seat-booked' },
    { label: 'Blocked', cls: 'bg-seat-blocked' },
    { label: 'Reserved', cls: 'bg-yellow-900' },
  ];
  return (
    <div className="flex flex-wrap gap-4 justify-center mt-6 text-xs text-neutral-400">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-2">
          <span className={`w-4 h-4 rounded-sm ${i.cls}`} />
          {i.label}
        </div>
      ))}
    </div>
  );
}

export default function SeatGrid({
  seatConfiguration,
  seats,
  selectedSeatIds = [],
  onSeatClick,
  isAdmin = false,
  size = 'md',
}) {
  const { rows, seatsPerRow } = seatConfiguration || {
    rows: ['A'],
    seatsPerRow: 1,
  };

  const byNumber = {};
  for (const s of seats) byNumber[s.seatNumber] = s;
  const selectedSet = new Set(selectedSeatIds);

  return (
    <div className="flex flex-col items-center gap-8">
      {/* Screen */}
      <div className="w-full max-w-2xl">
        <div className="h-2 rounded-full bg-gradient-to-b from-gold to-gold/30 shadow-[0_0_40px_rgba(212,175,55,0.4)]" />
        <p className="text-center text-xs uppercase tracking-[0.4em] text-gold mt-2">
          Screen
        </p>
      </div>

      {/* Seat rows */}
      <div className="overflow-x-auto w-full">
        <div className="flex flex-col items-center gap-1 min-w-max mx-auto">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-1">
              <span className="w-5 text-xs text-neutral-500 text-right pr-1">
                {row}
              </span>
              {Array.from({ length: seatsPerRow }, (_, i) => {
                const num = `${row}${i + 1}`;
                const seat = byNumber[num];
                if (!seat) {
                  return <span key={num} className="w-8 h-8" />;
                }
                return (
                  <Seat
                    key={num}
                    seat={seat}
                    selected={selectedSet.has(seat.id)}
                    onClick={onSeatClick}
                    disabled={isAdmin ? false : undefined}
                    size={size}
                  />
                );
              })}
              <span className="w-5 text-xs text-neutral-500 pl-1">{row}</span>
            </div>
          ))}
        </div>
      </div>

      <Legend />
    </div>
  );
}