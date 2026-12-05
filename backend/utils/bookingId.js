// backend/utils/bookingId.js
import crypto from 'crypto';

/**
 * Generate a human-friendly, effectively collision-free booking ID.
 * Format: MB-YYYYMMDD-XXXXXX
 * Example: MB-20261220-A3F9C1
 */
export function generateBookingId() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MB-${date}-${rand}`;
}