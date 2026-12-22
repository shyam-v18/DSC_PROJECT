export const YEAR_LABELS = {
  "1": "1st",
  "2": "2nd",
  "3": "3rd",
  "4": "4th",
  "5": "5th",
};

export const YEAR_OPTIONS = [
  { value: "1", label: "1st Year" },
  { value: "2", label: "2nd Year" },
  { value: "3", label: "3rd Year" },
  { value: "4", label: "4th Year" },
  { value: "5", label: "5th Year" },
];

export const COMMON_COURSES = [
  "BCA", "BBA", "BSc", "BCom", "BA", "BTech", "BE",
  "MCA", "MBA", "MSc", "MTech", "BEd", "BPharm", "BArch", "LLB", "MBBS",
];

function getAudiences(show) {
  if (Array.isArray(show.audiences) && show.audiences.length > 0) return show.audiences;
  if (show.audience) return [show.audience];
  return [];
}

function getYears(show) {
  if (show.years && show.years.length > 0) return show.years;
  if (show.year) return [show.year];
  return [];
}

function getCourses(show) {
  if (show.courses && show.courses.length > 0) return show.courses;
  if (show.course) return [show.course];
  return [];
}

export function formatAudience(show) {
  const auds = getAudiences(show);
  if (auds.length === 0) return "Everyone (legacy)";

  const parts = [];

  if (auds.includes("boys")) {
    const ys = getYears(show).map((y) => YEAR_LABELS[y] || y).join(", ");
    const cs = getCourses(show).join(", ");
    parts.push(`Boys · ${ys || "—"} Year${getYears(show).length > 1 ? "s" : ""} · ${cs || "—"}`);
  }
  if (auds.includes("girls")) parts.push("All Girls");
  if (auds.includes("teachers")) parts.push("All Teachers");
  if (auds.includes("students")) {
    // legacy
    const ys = getYears(show).map((y) => YEAR_LABELS[y] || y).join(", ");
    const cs = getCourses(show).join(", ");
    parts.push(`Students · ${ys} Year · ${cs}`);
  }

  return parts.join("  +  ");
}