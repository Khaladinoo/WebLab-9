import mongoose from 'mongoose';
import { applyToJSON } from './Author.js';

const currentYear = new Date().getFullYear();
const VALID_GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const bookSchema = new mongoose.Schema(
  {
    
  })