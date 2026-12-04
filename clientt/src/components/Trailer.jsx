// clientt/src/components/Trailer.jsx
import { getTrailerEmbed } from '../utils/trailerEmbed.js';

export default function Trailer({ url }) {
  const embed = getTrailerEmbed(url);
  if (!embed) return null;

  return (
    <section className="bg-cinema-black py-16 px-6 md:px-12">
      <div className="max-w-5xl mx-auto">
        <p className="text-gold uppercase tracking-[0.35em] text-xs mb-4">
          Trailer
        </p>
        <div
          className="relative w-full rounded-2xl overflow-hidden border border-cinema-border shadow-2xl bg-black"
          style={{ paddingTop: '56.25%' }}
        >
          {embed.type === 'iframe' ? (
            <iframe
              src={embed.src}
              title="Movie trailer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            />
          ) : (
            <video
              src={embed.src}
              controls
              className="absolute inset-0 w-full h-full"
            />
          )}
        </div>
      </div>
    </section>
  );
}