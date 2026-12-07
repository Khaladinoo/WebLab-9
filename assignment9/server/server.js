import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from './models/User.js';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';
import {
  requestLogger,
  validateId,
  requireAuth,
  requireRole,
  sendUnauthorized,
} from './middleware/auth.js';

// Load configuration from environment variables
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// Enforce strong JWT_SECRET presence (>= 32 characters) before starting the server
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET must be set in environment and be at least 32 characters long.');
  process.exit(1);
}

// Pre-computed dummy bcrypt hash (cost 12) used when login email is not found to equalize response timing
const DUMMY_PASSWORD_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO9.2d5F5mE/2F3wR9N8B1xL7Q0kS6u1a';

const VALID_GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
const VALID_SORTS = ['title', 'year', 'rating', 'createdAt'];

const app = express();

// ==========================================
// 1. GLOBAL MIDDLEWARE (DELIBERATE ORDER)
// ==========================================

// 1) CORS must run before requireAuth so browser OPTIONS preflight requests never fail without a token
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Total-Count', 'Location', 'WWW-Authenticate'],
  })
);

// 2) Parse incoming JSON bodies
app.use(express.json());

// 3) Catch malformed JSON syntax errors early and return 400 JSON
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }
  next(err);
});

// 4) Request logger logs method, URL, status code, and duration on response finish (never bodies or tokens)
app.use(requestLogger);

// Helper to escape special regex characters in user search queries
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Unified database error translator converting Mongoose/MongoDB errors into standard HTTP responses
function handleDatabaseError(err, res, next) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate resource already exists' });
  }
  return next(err);
}

// Helper to validate registration/login email and password input rules
function validateCredentials(email, password, { enforcePasswordPolicy = false } = {}) {
  const details = [];
  if (typeof email !== 'string' || email.trim().length === 0) {
    details.push('Email must be a non-empty string');
  }
  if (typeof password !== 'string' || password.length === 0) {
    details.push('Password must be a non-empty string');
  } else if (enforcePasswordPolicy) {
    if (password.length < 8) {
      details.push('Password must be at least 8 characters long');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      details.push('Password must not exceed 72 bytes');
    }
  }
  return details;
}

// ==========================================
// 2. PUBLIC AUTH ROUTES (/api/auth)
// ==========================================

// POST /api/auth/register - Create a normal user account (ignores any role field in request body)
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const details = validateCredentials(email, password, { enforcePasswordPolicy: true });
    if (details.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = new User({
      email,
      passwordHash,
      role: 'user',
    });

    await user.save();
    res.status(201).json(user);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// POST /api/auth/login - Authenticate credentials and issue a signed HS256 JWT
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const details = validateCredentials(email, password, { enforcePasswordPolicy: false });
    if (details.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    // Run bcrypt.compare even when user does not exist to prevent timing-based email enumeration
    const hashToCompare = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
    const isMatch = await bcrypt.compare(password, hashToCompare);

    if (!user || !isMatch) {
      return sendUnauthorized(res, 'Invalid email or password');
    }

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      JWT_SECRET,
      { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 3. PROTECTED AUTH ROUTE (/api/me)
// ==========================================

// GET /api/me - Return the authenticated user's profile
app.get('/api/me', requireAuth, (req, res) => {
  res.json(req.user);
});

// ==========================================
// 4. PROTECTED AUTHORS ROUTES (/api/authors)
// ==========================================

// Require authentication for all /api/authors endpoints
app.use('/api/authors', requireAuth);

// GET /api/authors - List all shared authors sorted alphabetically
app.get('/api/authors', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    next(err);
  }
});

// GET /api/authors/:id - Retrieve a single author by ID
app.get('/api/authors/:id', validateId, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    res.json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// POST /api/authors - Any authenticated user can create a new author
app.post('/api/authors', async (req, res, next) => {
  try {
    const { id, ...body } = req.body || {};
    const author = new Author(body);
    await author.save();
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// PATCH /api/authors/:id - Admin-only author update
app.patch('/api/authors/:id', validateId, requireRole('admin'), async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    const { id, ...updates } = req.body || {};
    Object.assign(author, updates);
    await author.save();

    res.json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// DELETE /api/authors/:id - Admin-only author deletion (still 409 if any user has books by this author)
app.delete('/api/authors/:id', validateId, requireRole('admin'), async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    const bookCount = await Book.countDocuments({ author: author._id });
    if (bookCount > 0) {
      return res.status(409).json({
        error: 'Cannot delete author who still has books in the reading list',
      });
    }

    await author.deleteOne();
    res.status(204).send();
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// ==========================================
// 5. PROTECTED & OWNER-SCOPED BOOKS ROUTES (/api/books)
// ==========================================

// Require authentication for all /api/books endpoints
app.use('/api/books', requireAuth);

// GET /api/books - Filter, search, sort, and paginate ONLY the authenticated user's books
app.get('/api/books', async (req, res, next) => {
  try {
    const { genre, read, author, tag, q, sort = 'createdAt', order = 'asc', limit = '10', page = '1' } = req.query;

    for (const val of Object.values(req.query)) {
      if (Array.isArray(val)) {
        return res.status(400).json({ error: 'Repeated query parameters are not allowed' });
      }
    }

    // Scope every book query strictly to the authenticated owner
    const filter = { owner: req.user._id };

    if (genre !== undefined) {
      if (!VALID_GENRES.includes(genre)) {
        return res.status(400).json({ error: 'Invalid genre query parameter' });
      }
      filter.genre = genre;
    }

    if (read !== undefined) {
      if (read !== 'true' && read !== 'false') {
        return res.status(400).json({ error: 'Invalid read query parameter; must be true or false' });
      }
      filter.read = read === 'true';
    }

    if (author !== undefined) {
      if (!mongoose.isValidObjectId(author)) {
        return res.status(400).json({ error: 'Invalid author ID in query parameter' });
      }
      filter.author = author;
    }

    if (tag !== undefined) {
      if (typeof tag !== 'string' || tag.trim().length === 0) {
        return res.status(400).json({ error: 'Invalid tag query parameter' });
      }
      filter.tags = tag.trim().toLowerCase();
    }

    if (q !== undefined) {
      if (typeof q !== 'string') {
        return res.status(400).json({ error: 'Invalid search query parameter' });
      }
      if (q.trim().length > 0) {
        filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
      }
    }

    if (!VALID_SORTS.includes(sort)) {
      return res.status(400).json({ error: `Invalid sort field; must be one of: ${VALID_SORTS.join(', ')}` });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({ error: 'Invalid order parameter; must be asc or desc' });
    }

    const parsedLimit = Number(limit);
    const parsedPage = Number(page);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      return res.status(400).json({ error: 'limit must be an integer between 1 and 50' });
    }
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      return res.status(400).json({ error: 'page must be a positive integer' });
    }

    const sortDir = order === 'asc' ? 1 : -1;
    const skip = (parsedPage - 1) * parsedLimit;

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .populate('author', 'name')
        .sort({ [sort]: sortDir, _id: 1 })
        .skip(skip)
        .limit(parsedLimit),
      Book.countDocuments(filter),
    ]);

    res.set('X-Total-Count', String(totalCount));
    res.json(books);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// GET /api/books/:id - Retrieve a single book owned by the caller (404 if missing or owned by another user)
app.get('/api/books/:id', validateId, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id }).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// POST /api/books - Create a new book owned by the authenticated caller (ignores any owner field in body)
app.post('/api/books', async (req, res, next) => {
  try {
    const { id, owner, ...body } = req.body || {};

    if (body.author !== undefined) {
      if (!mongoose.isValidObjectId(body.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: body.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    const book = new Book({
      ...body,
      owner: req.user._id,
    });
    await book.save();
    await book.populate('author', 'name');

    res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// PUT /api/books/:id - Replace an existing book owned by the caller (owner cannot be changed)
app.put('/api/books/:id', validateId, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, owner, ...body } = req.body || {};

    if (body.author !== undefined) {
      if (!mongoose.isValidObjectId(body.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: body.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    book.title = body.title;
    book.author = body.author;
    book.year = body.year;
    book.genre = body.genre !== undefined ? body.genre : 'other';
    book.read = body.read !== undefined ? body.read : false;
    book.rating = body.rating !== undefined ? body.rating : null;
    book.tags = body.tags !== undefined ? body.tags : [];

    await book.save();
    await book.populate('author', 'name');

    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// PATCH /api/books/:id - Partially update an existing book owned by the caller (owner cannot be changed)
app.patch('/api/books/:id', validateId, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, owner, ...updates } = req.body || {};

    if (updates.author !== undefined) {
      if (!mongoose.isValidObjectId(updates.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: updates.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    if (updates.read === false && updates.rating === undefined) {
      updates.rating = null;
    }

    Object.assign(book, updates);
    await book.save();
    await book.populate('author', 'name');

    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// DELETE /api/books/:id - Delete a book owned by the caller (404 if missing or owned by another user)
app.delete('/api/books/:id', validateId, async (req, res, next) => {
  try {
    const book = await Book.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).send();
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// ==========================================
// 6. PROTECTED & OWNER-SCOPED STATS ROUTE (/api/stats)
// ==========================================

// GET /api/stats - Compute reading statistics strictly from the authenticated caller's books
app.get('/api/stats', requireAuth, async (req, res, next) => {
  try {
    const books = await Book.find({ owner: req.user._id }, 'read rating genre');

    const total = books.length;
    const read = books.filter((b) => b.read).length;
    const unread = total - read;

    const ratedBooks = books.filter((b) => b.rating !== null && b.rating !== undefined);
    const averageRating =
      ratedBooks.length > 0
        ? Number((ratedBooks.reduce((sum, b) => sum + b.rating, 0) / ratedBooks.length).toFixed(2))
        : null;

    const byGenre = {};
    for (const b of books) {
      byGenre[b.genre] = (byGenre[b.genre] || 0) + 1;
    }

    res.json({
      total,
      read,
      unread,
      averageRating,
      byGenre,
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 7. FALLBACK & GLOBAL ERROR MIDDLEWARE
// ==========================================

// 404 fallback for unmatched /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Four-parameter global error middleware returning safe 500 JSON
app.use((err, req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Something went wrong' });
});

// Connect to MongoDB, initialize indexes (rebuilding updated Book index), and start server
async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');

    await User.init();
    await Author.init();
    await Book.init();
    console.log('Database indexes initialized.');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();