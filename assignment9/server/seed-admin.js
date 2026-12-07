import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from './models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_EMAIL.trim()) {
  console.error('FATAL: ADMIN_EMAIL environment variable is missing.');
  process.exit(1);
}

if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
  console.error('FATAL: ADMIN_PASSWORD environment variable is missing or invalid (must be 8 chars to 72 bytes).');
  process.exit(1);
}

async function seedAdmin() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await User.init();

    const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await User.deleteOne({ email: normalizedEmail });
    const admin = new User({
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
    });
    await admin.save();

    console.log(`Administrator account ready: ${admin.email} (id: ${admin.id})`);
  } catch (err) {
    console.error('Seed admin error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();