// backend/utils/defaultSeatLayout.js

/**
 * Build a default seat layout: rows A–E, 8 seats each = 40 seats.
 * Overridable per show via seatConfiguration on the Show document.
 */
export const buildSeats = ({ rows, seatsPerRow }) => {
  const out = [];
  for (const row of rows) {
    for (let col = 1; col <= seatsPerRow; col++) {
      out.push({
        seatNumber: `${row}${col}`,
        row,
        column: col,
      });
    }
  }
  return out;
};

export const DEFAULT_SEAT_CONFIG = {
  rows: ['A', 'B', 'C', 'D', 'E'],
  seatsPerRow: 8,
};

/**
 * Sanitise an incoming seatConfiguration from admin input.
 * Returns a normalised object or throws a 400-style error string.
 */
export function normaliseSeatConfig(input) {
  if (!input) return { ...DEFAULT_SEAT_CONFIG };

  const rows = Array.isArray(input.rows)
    ? input.rows.map((r) => String(r).toUpperCase().trim()).filter(Boolean)
    : DEFAULT_SEAT_CONFIG.rows;

  const seatsPerRow = Number(input.seatsPerRow) || DEFAULT_SEAT_CONFIG.seatsPerRow;

  if (rows.length === 0) throw new Error('Rows list cannot be empty');
  if (rows.length > 26) throw new Error('At most 26 rows are supported');
  if (seatsPerRow < 1 || seatsPerRow > 50)
    throw new Error('seatsPerRow must be between 1 and 50');
  if (new Set(rows).size !== rows.length)
    throw new Error('Duplicate row labels are not allowed');

  return { rows, seatsPerRow };
}