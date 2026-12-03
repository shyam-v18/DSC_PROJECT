// backend/controllers/authController.js
import User from '../models/User.js';
import { parseEmail } from '../utils/emailParser.js';
import { signToken } from '../utils/jwt.js';

const isProd = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

/* ---------------------------------------------------------------------
   POST /api/auth/register
   Self-registration is allowed for STUDENT and TEACHER only.
   Admins must be seeded with scripts/seedAdmin.js.
--------------------------------------------------------------------- */
export const register = async (req, res) => {
  const { email, password } = req.body;

  const parsed = parseEmail(email);
  if (!parsed) {
    return res.status(400).json({
      message:
        'Email does not match any valid institutional pattern (student, teacher, or admin).',
    });
  }

  if (parsed.role === 'ADMIN') {
    return res.status(403).json({
      message: 'Admin accounts cannot self-register. Contact IT.',
    });
  }

  const exists = await User.findOne({ email: parsed.email });
  if (exists) {
    return res
      .status(409)
      .json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await User.hashPassword(password);

  const user = await User.create({
    name: parsed.name,
    email: parsed.email,
    passwordHash,
    role: parsed.role,
    gender: parsed.gender,
    branch: parsed.branch,
  });

  const token = signToken(user);
  res.cookie('token', token, cookieOptions);

  return res.status(201).json({ user: user.toSafeJSON(), token });
};

/* ---------------------------------------------------------------------
   POST /api/auth/login
   Same response for bad-email vs bad-password (prevents enumeration).
--------------------------------------------------------------------- */
export const login = async (req, res) => {
  const { email, password } = req.body;

  const parsed = parseEmail(email);
  if (!parsed) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const user = await User.findOne({ email: parsed.email }).select(
    '+passwordHash'
  );
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const ok = await user.comparePassword(password);
  if (!ok) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (!user.active) {
    return res.status(403).json({ message: 'Account is disabled' });
  }

  const token = signToken(user);
  res.cookie('token', token, cookieOptions);

  return res.json({ user: user.toSafeJSON(), token });
};

/* ---------------------------------------------------------------------
   GET /api/auth/me
--------------------------------------------------------------------- */
export const me = (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
};

/* ---------------------------------------------------------------------
   POST /api/auth/logout
--------------------------------------------------------------------- */
export const logout = (_req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
  return res.json({ message: 'Logged out' });
};