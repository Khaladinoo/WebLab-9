import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from './models/User.js';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const SEED_PASSWORD = process.env.SEED_PASSWORD;

// Verify SEED_PASSWORD is supplied via environment variables rather than hardcoded
if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
  console.error('FATAL: SEED_PASSWORD must be set in .env and be at least 8 characters long.');
  process.exit(1);
}

// Idempotent seeding routine populating users, admin, authors, and owner-scoped books
async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB for seeding...');

    // Clear existing collections
    await Book.deleteMany({});
    await Author.deleteMany({});
    await User.deleteMany({});

    // Drop old Assignment 10 compound index on books if present before rebuilding per-owner index
    await Book.collection.dropIndexes().catch(() => {});

    // Ensure schema indexes are built
    await User.init();
    await Author.init();
    await Book.init();

    // Hash the shared seed password with bcrypt (cost 12)
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

    // Create two regular users and one administrator
    const [alice, bob, admin] = await User.insertMany([
      { email: 'alice@example.com', passwordHash, role: 'user' },
      { email: 'bob@example.com', passwordHash, role: 'user' },
      { email: 'admin@example.com', passwordHash, role: 'admin' },
    ]);

    const authors = await Author.insertMany([
      {name: 'Frank Herbert' ,born: 1920},
      {name: 'Yuval Noah Harari' ,born: 1976},
      {name: 'J.R.R. Tolkien' ,born: 1892},
      {name: 'George Orwell' ,born: 1903},
      {name: 'Andy Weir' ,born: 1972},
    ]);

    // Destructure inserted authors into named references
    const [herbert, harari, tolkien, orwell, weir] = authors;

    // Insert 8 books split across Alice and Bob across multiple genres and tags
    await Book.insertMany([
      {
        title: 'Dune',
        author: herbert._id,
        owner: alice._id,
        year: 1965,
        genre: 'science',
        read: true,
        rating: 5,
        tags: ['sci-fi', 'classic', 'space'],
      },
      {
        title: 'Sapiens',
        author: harari._id,
        owner: alice._id,
        year: 2011,
        genre: 'history',
        read: true,
        rating: 4,
        tags: ['humanity', 'anthropology'],
      },
      {
        title: 'The Hobbit',
        author: tolkien._id,
        owner: alice._id,
        year: 1937,
        genre: 'fantasy',
        read: true,
        rating: 5,
        tags: ['adventure', 'middle-earth'],
      },
      {
        title: '1984',
        author: orwell._id,
        owner: alice._id,
        year: 1949,
        genre: 'fiction',
        read: false,
        rating: null,
        tags: ['dystopian', 'classic'],
      },
      {
        title: 'Dune Messiah',
        author: herbert._id,
        owner: bob._id,
        year: 1969,
        genre: 'science',
        read: true,
        rating: 4,
        tags: ['sci-fi', 'sequel'],
      },
      {
        title: 'Homo Deus',
        author: harari._id,
        owner: bob._id,
        year: 2015,
        genre: 'non-fiction',
        read: false,
        rating: null,
        tags: ['future', 'technology'],
      },
      {
        title: 'Animal Farm',
        author: orwell._id,
        owner: bob._id,
        year: 1945,
        genre: 'fiction',
        read: true,
        rating: 5,
        tags: ['satire', 'classic'],
      },
      {
        title: 'Project Hail Mary',
        author: weir._id,
        owner: bob._id,
        year: 2021,
        genre: 'science',
        read: false,
        rating: null,
        tags: ['space', 'survival'],
      },
    ]);

    console.log(`Seed completed: 3 users (${alice.email}, ${bob.email}, ${admin.email}), 5 authors, and 8 books inserted.`);
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

seed();