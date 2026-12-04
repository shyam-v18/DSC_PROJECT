// clientt/src/utils/trailerEmbed.js

/**
 * Normalise a trailer URL to either:
 *   { type: 'iframe', src }   — YouTube embed
 *   { type: 'video',  src }   — direct MP4
 *   null                       — nothing usable
 */
export function getTrailerEmbed(url) {
  if (!url || typeof url !== 'string') return null;
  const u = url.trim();
  if (!u) return null;

  // YouTube — watch / short / embed
  const yt = u.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/i
  );
  if (yt) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}` };
  }

  // Direct video file
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u)) {
    return { type: 'video', src: u };
  }

  // Unknown but a URL — try iframe anyway (Vimeo etc.)
  if (/^https?:\/\//i.test(u)) {
    return { type: 'iframe', src: u };
  }

  return null;
}