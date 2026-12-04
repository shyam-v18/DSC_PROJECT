// backend/services/seatService.js
import ShowSeat from '../models/ShowSeat.js';
import Show from '../models/Show.js';
import { buildSeats, normaliseSeatConfig } from '../utils/defaultSeatLayout.js';

/**
 * Ensure this show has one ShowSeat doc per configured seat.
 * Idempotent — safe to call multiple times; uses bulkWrite to skip
 * duplicates (relies on the unique index for safety).
 */
export async function ensureSeatsForShow(showId) {
  const show = await Show.findById(showId);
  if (!show) throw new Error('Show not found');

  const existing = await ShowSeat.countDocuments({ showId });
  const config = normaliseSeatConfig(show.seatConfiguration);
  const expected = config.rows.length * config.seatsPerRow;

  if (existing === expected) return; // already generated

  const seats = buildSeats(config).map((s) => ({
    updateOne: {
      filter: { showId, seatNumber: s.seatNumber },
      update: { $setOnInsert: { ...s, showId, state: 'AVAILABLE' } },
      upsert: true,
    },
  }));

  await ShowSeat.bulkWrite(seats, { ordered: false });
}

export async function getSeatsForShow(showId) {
  const seats = await ShowSeat.find({ showId }).sort({ row: 1, column: 1 });
  return seats;
}

export async function deleteSeatsForShow(showId) {
  await ShowSeat.deleteMany({ showId });
}