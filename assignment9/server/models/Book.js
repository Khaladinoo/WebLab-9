import mongoose from 'mongoose';
import { applyToJSON } from './User.js';

const currentYear = new Date().getFullYear();
const VALID_GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title must be at least 1 character'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'Author is required'],
    },
  
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    // Publication year (required integer between 1000 and current year)
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1000, 'Year must be at least 1000'],
      max: [currentYear, `Year cannot exceed ${currentYear}`],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer',
      },
    },
    genre: {
      type: String,
      enum: {
        values: VALID_GENRES,
        message: `Genre must be one of: ${VALID_GENRES.join(', ')}`,
      },
      default: 'other',
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: [
        {
          validator: (v) => v === null || Number.isInteger(v),
          message: 'Rating must be an integer between 1 and 5, or null',
        },
        {
          validator(v) {
            if (v !== null && v !== undefined && !this.read) {
              return false;
            }
            return true;
          },
          message: 'Rating can only be set when the book is marked as read',
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, 'Each tag must be at least 1 character'],
          maxlength: [20, 'Each tag must be at most 20 characters'],
        },
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: 'A book can have at most 5 tags',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

bookSchema.index(
  { title: 1, author: 1, owner: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);
applyToJSON(bookSchema);

export const Book = mongoose.model('Book', bookSchema);