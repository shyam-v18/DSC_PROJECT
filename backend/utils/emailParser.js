// backend/utils/emailParser.js

const DOMAIN = (process.env.ALLOWED_EMAIL_DOMAIN || 'giet.edu').toLowerCase();

const BRANCHES = (process.env.ALLOWED_BRANCHES || 'CSE,ECE,ME,CE,EE,IT')
  .split(',')
  .map((b) => b.trim().toLowerCase())
  .filter(Boolean);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// student: male-cse-shyam@giet.edu | female-ece-priya@giet.edu
const studentRe = new RegExp(
  `^(male|female)-(${BRANCHES.join('|')})-([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);

// teacher: teacher/rahul@giet.edu  (accept "/" or "-")
const teacherRe = new RegExp(
  `^teacher[\\/-]([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);

// admin: admin/root@giet.edu  (accept "/" or "-")
const adminRe = new RegExp(
  `^admin[\\/-]([a-z][a-z0-9]*)@${escapeRegex(DOMAIN)}$`,
  'i'
);

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/**
 * Parse an institutional email.
 * Returns null if it does not match any allowed pattern.
 */
export const parseEmail = (email) => {
  if (typeof email !== 'string') return null;
  const raw = email.trim();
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
      gender: null,
      branch: null,
    };
  }

  m = raw.match(adminRe);
  if (m) {
    return {
      role: 'ADMIN',
      name: titleCase(m[1]),
      email: raw.toLowerCase(),
      gender: null,
      branch: null,
    };
  }

  return null;
};

export const ALLOWED_BRANCHES = BRANCHES.map((b) => b.toUpperCase());
export const EMAIL_DOMAIN = DOMAIN;