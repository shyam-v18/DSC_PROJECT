// clientt/src/components/TicketCard.jsx
import { formatDate } from '../utils/showDate.js';

export default function TicketCard({ booking }) {
  const s = booking.snapshot || {};
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <div className="w-full max-w-md rounded-2xl overflow-hidden border border-cinema-border bg-cinema-surface shadow-2xl">
      {/* Top stub */}
      <div className="p-6 border-b-2 border-dashed border-cinema-border">
        <p className="text-[10px] uppercase tracking-[0.4em] text-gold text-center">
          GIET University Movie Hall
        </p>
        <h2 className="font-display text-3xl text-white text-center mt-2 leading-tight">
          {s.movieTitle || 'Movie'}
        </h2>
        <p className="text-center text-neutral-400 text-sm mt-1">
          {formatDate(s.date)} · {s.startTime} – {s.endTime}
        </p>
      </div>

      {/* Seat + info */}
      <div className="p-6 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Seat</span>
          <span className="text-gold font-bold text-lg">{booking.seatNumber}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Name</span>
          <span className="text-white">{s.userName}</span>
        </div>
        {s.userBranch && (
          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Branch</span>
            <span className="text-white">{s.userBranch}</span>
          </div>
        )}
        {s.userGender && (
          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Gender</span>
            <span className="text-white">{s.userGender}</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Booking ID</span>
          <span className="text-white font-mono text-xs">{booking.bookingId}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Status</span>
          <span
            className={`font-semibold ${
              isCancelled ? 'text-red-400' : 'text-green-400'
            }`}
          >
            {booking.status}
          </span>
        </div>
      </div>

      {/* Bottom stub */}
      <div className="px-6 py-4 bg-cinema-black border-t border-cinema-border text-center">
        <p className="text-[10px] text-neutral-500 tracking-wider">
          Please carry your college ID. Show this ticket at the entrance.
        </p>
      </div>
    </div>
  );
}