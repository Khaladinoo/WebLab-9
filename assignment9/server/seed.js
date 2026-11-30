import mongoose from 'mongoose';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, {serverSelectionTimeoutMS: 5000});
    console.log('Connected to MongoDB for seeding...');

    await Book.deleteMany({});
    await Author.deleteMany({});

    await Author.init();
    await Book.init();
  }
}