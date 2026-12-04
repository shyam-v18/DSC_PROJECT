// clientt/src/utils/showDate.js

export function formatDate(iso) {
  if (!iso) return '';
  // treat as local date — no timezone conversion
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function isPast(iso) {
  return iso < todayISO();
}