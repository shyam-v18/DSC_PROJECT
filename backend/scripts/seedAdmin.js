// backend/scripts/seedAdmin.js
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import { parseEmail } from '../utils/emailParser.js';

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
  console.error('Usage: node scripts/seedAdmin.js <admin-email> <password>');
  process.exit(1);
}

const parsed = parseEmail(email);
if (!parsed || parsed.role !== 'ADMIN') {
  console.error(
    `Email must match admin pattern, e.g. admin/root@giet.edu`
  );
  process.exit(1);
}

if (password.length < 8) {
  console.error('Password must be at least 8 characters');
  process.exit(1);
}

await connectDB();

const existing = await User.findOne({ email: parsed.email });
if (existing) {
  console.log(`Admin already exists: ${parsed.email}`);
  await mongoose.disconnect();
  process.exit(0);
}

const passwordHash = await User.hashPassword(password);
await User.create({
  name: parsed.name,
  email: parsed.email,
  passwordHash,
  role: 'ADMIN',
});

console.log(`✅ Admin created: ${parsed.email}`);
await mongoose.disconnect();
process.exit(0);