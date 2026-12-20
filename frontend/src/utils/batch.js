export const YEAR_LABELS = {
  "1": "1st",
  "2": "2nd",
  "3": "3rd",
  "4": "4th",
  "5": "5th",
};

export function formatBatch(year, course) {
  if (!year || !course) return null;
  return `${YEAR_LABELS[year] || year} Year ${course}`;
}

export function isYearCourseBatch(batch) {
  return /^\d+(st|nd|rd|th)\s+Year\s+/i.test(batch || "");
}

export const ALL_BATCHES = "All Batches";