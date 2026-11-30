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

    const authors = await Author.insertMany([
        {name: 'Frank Herbert' ,born: 1920},
        {name: 'Yuval Noah Harari' ,born: 1976},
        {name: 'J.R.R  Tolkien' ,born: 1892},
        {name: 'George Orwell' ,born: 1903},
        {name: 'Andy Weir' ,born: 1972},
    ]);
    const [herbert, harari, tolkien, orwell, weir] = authors;

    await Book.insertMany([
      {
        title: 'Dune',
        author: herbert._id,
        year: 1965,
        genre: 'science',
        read: true,
        rating: 5,
        tags: ['sci-fi', 'classic', 'space'],
      },
      {
        title: 'Dune Messiah',
        author: herbert._id,
        year: 1969,
        genre: 'science',
        read: true,
        rating: 4,
        tags: ['sci-fi', 'sequel'],
      },
      {
        title: 'Sapiens',
        author: harari._id,
        year: 2011,
        genre: 'history',
        read: true,
        rating: 4,
        tags: ['humanity', 'anthropology'],
      },
      {
        title: 'Homo Deus',
        author: harari._id,
        year: 2015,
        genre: 'non-fiction',
        read: false,
        rating: null,
        tags: ['future', 'technology'],
      },
      {
        title: 'The Hobbit',
        author: tolkien._id,
        year: 1937,
        genre: 'fantasy',
        read: true,
        rating: 5,
        tags: ['adventure', 'middle-earth'],
      },
      {
        title: '1984',
        author: orwell._id,
        year: 1949,
        genre: 'fiction',
        read: false,
        rating: null,
        tags: ['dystopian', 'classic'],
      },
      {
        title: 'Animal Farm',
        author: orwell._id,
        year: 1945,
        genre: 'fiction',
        read: true,
        rating: 5,
        tags: ['satire', 'classic'],
      },
      {
        title: 'Project Hail Mary',
        author: weir._id,
        year: 2021,
        genre: 'science',
        read: false,
        rating: null,
        tags: ['space', 'survival'],
      },
    ]);

    console.log('Seed completed: 5 authors and 8 books inserted.');
  } catch (err) {
    // Log any database or validation errors and set a non-zero exit code
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

seed();