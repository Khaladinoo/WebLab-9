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
  }
}