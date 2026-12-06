import mongoose from 'mongoose';
import { applyToJSON } from './User.js';

const currentYear = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      minlength: [1, 'Author name must be at least 1 character'],
      maxlength: [100, 'Author name must be at most 100 characters'],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, 'Birth year must be at least 1000'],
      max: [currentYear, `Birth year cannot exceed ${currentYear}`],
      validate: {
        validator: (v) => v === undefined || v === null || Number.isInteger(v),
        message: 'Birth year must be an integer',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

applyToJSON(authorSchema);

export const Author = mongoose.model('Author', authorSchema);