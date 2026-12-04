// clientt/src/components/MovieHero.jsx
import { Link } from 'react-router-dom';

export default function MovieHero({
  movie,
  loginTarget,
  loginLabel,
  showLogin,
}) {
  const bg = movie?.posterUrl
    ? `linear-gradient(to bottom, rgba(10,10,10,0.35) 0%, rgba(10,10,10,0.55) 45%, rgba(10,10,10,0.92) 85%, rgba(10,10,10,1) 100%), url("${movie.posterUrl}")`
    : 'linear-gradient(180deg, #0a0a0a 0%, #141414 100%)';

  return (
    <section
      className="relative min-h-screen w-full flex flex-col justify-between"
      style={{
        backgroundImage: bg,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* top bar */}
      <div className="flex justify-between items-center px-6 md:px-12 py-6">
        <span className="font-display text-2xl tracking-[0.3em] text-white/90">
          CMH
        </span>
        {showLogin && (
          <Link
            to={loginTarget}
            className="px-6 py-2 rounded-lg bg-gold text-black font-semibold hover:bg-gold-soft transition shadow-lg"
          >
            {loginLabel}
          </Link>
        )}
      </div>

      {/* bottom info block */}
      <div className="px-6 md:px-12 pb-16 md:pb-24 max-w-3xl">
        <p className="text-gold uppercase tracking-[0.35em] text-xs mb-3">
          Now Showing
        </p>
        <h1 className="font-display text-5xl md:text-8xl leading-none text-white mb-6 drop-shadow-2xl">
          {movie?.title || 'No Movie Scheduled'}
        </h1>
        {movie?.description && (
          <p className="text-neutral-300 text-base md:text-lg max-w-2xl leading-relaxed">
            {movie.description}
          </p>
        )}
      </div>
    </section>
  );
}