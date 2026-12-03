// clientt/src/utils/emailParser.js
const DOMAIN = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN || 'giet.edu').toLowerCase();

const BRANCHES = (import.meta.env.VITE_ALLOWED_BRANCHES || 'CSE,ECE,ME,CE,EE,IT')
  .split(',')
  .map((b) => b.trim().toLowerCase())
  .filter(Boolean);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const studentRe = new RegExp(
  `^(male|female)-(${BRANCHES.join('|')})-([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);
const teacherRe = new RegExp(
  `^teacher[\\/-]([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);
const adminRe = new RegExp(
  `^admin[\\/-]([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export function parseEmail(email) {
  if (!email) return null;
  const raw = String(email).trim();
  if (!raw) return null;

  let m = raw.match(studentRe);
  if (m) {
    return {
      role: 'STUDENT',
      gender: m[1].toLowerCase() === 'male' ? 'MALE' : 'FEMALE',
      branch: m[2].toUpperCase(),
      name: titleCase(m[3]),
      email: raw.toLowerCase(),
    };
  }
  m = raw.match(teacherRe);
  if (m) {
    return {
      role: 'TEACHER',
      name: titleCase(m[1]),
      email: raw.toLowerCase(),
    };
  }
  m = raw.match(adminRe);
  if (m) {
    return {
      role: 'ADMIN',
      name: titleCase(m[1]),
      email: raw.toLowerCase(),
    };
  }
  return null;
}