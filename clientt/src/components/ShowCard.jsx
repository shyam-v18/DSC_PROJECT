// clientt/src/components/ShowCard.jsx
import { formatDate } from '../utils/showDate.js';

function Badge({ children, accent = false }) {
  return (
    <span
      className={`px-2 py-1 text-xs rounded ${
        accent ? 'bg-gold/20 text-gold' : 'bg-neutral-800 text-neutral-300'
      }`}
    >
      {children}
    </span>
  );
}

export default function ShowCard({ show, onBook }) {
  return (
    <div className="rounded-xl overflow-hidden bg-cinema-surface border border-cinema-border flex flex-col md:flex-row">
      <div className="md:w-48 bg-neutral-900 shrink-0">
        {show.movie?.posterUrl ? (
          <img
            src={show.movie.posterUrl}
            alt={show.movie.title}
            className="w-full h-48 md:h-full object-cover"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        ) : (
          <div className="w-full h-48 md:h-full flex items-center justify-center text-neutral-700 text-xs">
            No poster
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="font-display text-2xl text-white leading-tight">
          {show.movie?.title || 'Untitled'}
        </h3>
        <p className="text-gold text-sm mt-1 font-medium">
          {formatDate(show.date)} · {show.startTime} – {show.endTime}
        </p>

        <div className="flex flex-wrap gap-2 mt-3">
          {show.allowedGenders.length === 0 ? (
            <Badge>All Genders</Badge>
          ) : (
            show.allowedGenders.map((g) => <Badge key={g}>{g}</Badge>)
          )}
          {show.allowedBranches.length === 0 ? (
            <Badge>All Branches</Badge>
          ) : (
            show.allowedBranches.map((b) => <Badge key={b}>{b}</Badge>)
          )}
          {show.teacherAllowed && <Badge accent>Teachers</Badge>}
        </div>

        {show.movie?.description && (
          <p className="text-neutral-500 text-sm mt-3 line-clamp-2">
            {show.movie.description}
          </p>
        )}

        <div className="mt-5">
          <button
            onClick={() => onBook(show.id)}
            className="px-6 py-2 rounded bg-gold text-black font-semibold hover:bg-gold-soft transition"
          >
            Book Your Seat →
          </button>
        </div>
      </div>
    </div>
  );
}