import mongoose from 'mongoose';
import { applyToJSON } from './Author.js';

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
  })