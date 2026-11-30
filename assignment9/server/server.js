import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';

// Load configuration from environment variables with default fallbacks
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const VALID_GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
const VALID_SORTS = ['title', 'year', 'rating', 'createdAt'];

const app = express();

// Configure CORS strictly for the single frontend client origin and expose X-Total-Count header
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ['X-Total-Count', 'Location'],
  })
);

// Parse incoming JSON payloads
app.use(express.json());

// Catch malformed JSON syntax errors and respond with 400 JSON instead of Express HTML
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }
  next(err);
});

// Helper to escape special regex characters in user search queries
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper to validate ObjectId format cleanly
function isValidId(id) {
  return mongoose.isValidObjectId(id);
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

// ==========================================
// AUTHORS ROUTES (/api/authors)
// ==========================================

// GET /api/authors - Retrieve all authors sorted alphabetically by name
app.get('/api/authors', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    next(err);
  }
});

// GET /api/authors/:id - Retrieve a single author by ObjectId
app.get('/api/authors/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    res.json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// POST /api/authors - Create a new author and return 201 with Location header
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

// PATCH /api/authors/:id - Partially update an existing author using find -> change -> save()
app.patch('/api/authors/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format' });
    }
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

// DELETE /api/authors/:id - Delete an author only if they have no associated books
app.delete('/api/authors/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    // Referential integrity check: prevent deleting an author who still has books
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
// BOOKS ROUTES (/api/books)
// ==========================================

// GET /api/books - Filter, search, sort, and paginate books with X-Total-Count header
app.get('/api/books', async (req, res, next) => {
  try {
    const { genre, read, author, tag, q, sort = 'createdAt', order = 'asc', limit = '10', page = '1' } = req.query;

    // Reject repeated query parameters (e.g., ?genre=fiction&genre=history)
    for (const val of Object.values(req.query)) {
      if (Array.isArray(val)) {
        return res.status(400).json({ error: 'Repeated query parameters are not allowed' });
      }
    }

    const filter = {};

    // Validate and apply genre filter
    if (genre !== undefined) {
      if (!VALID_GENRES.includes(genre)) {
        return res.status(400).json({ error: 'Invalid genre query parameter' });
      }
      filter.genre = genre;
    }

    // Validate and apply read boolean filter
    if (read !== undefined) {
      if (read !== 'true' && read !== 'false') {
        return res.status(400).json({ error: 'Invalid read query parameter; must be true or false' });
      }
      filter.read = read === 'true';
    }

    // Validate and apply author ObjectId filter
    if (author !== undefined) {
      if (!isValidId(author)) {
        return res.status(400).json({ error: 'Invalid author ID in query parameter' });
      }
      filter.author = author;
    }

    // Validate and apply tag filter
    if (tag !== undefined) {
      if (typeof tag !== 'string' || tag.trim().length === 0) {
        return res.status(400).json({ error: 'Invalid tag query parameter' });
      }
      filter.tags = tag.trim().toLowerCase();
    }

    // Validate and apply case-insensitive title search regex
    if (q !== undefined) {
      if (typeof q !== 'string') {
        return res.status(400).json({ error: 'Invalid search query parameter' });
      }
      if (q.trim().length > 0) {
        filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
      }
    }

    // Validate sort field and order direction
    if (!VALID_SORTS.includes(sort)) {
      return res.status(400).json({ error: `Invalid sort field; must be one of: ${VALID_SORTS.join(', ')}` });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({ error: 'Invalid order parameter; must be asc or desc' });
    }

    // Validate pagination parameters (limit: 1..50, page: >= 1)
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

    // Execute paginated query with populated author and total count query concurrently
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

// GET /api/books/:id - Retrieve a single book by ObjectId with populated author
app.get('/api/books/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format' });
    }
    const book = await Book.findById(req.params.id).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// POST /api/books - Create a new book after verifying the referenced author exists
app.post('/api/books', async (req, res, next) => {
  try {
    const { id, ...body } = req.body || {};

    // Verify author ID validity and existence in the database
    if (body.author !== undefined) {
      if (!isValidId(body.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: body.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    const book = new Book(body);
    await book.save();
    await book.populate('author', 'name');

    res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// PUT /api/books/:id - Fully replace an existing book record (omitted optional fields reset to defaults)
app.put('/api/books/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format' });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, ...body } = req.body || {};

    // Verify referenced author exists if provided
    if (body.author !== undefined) {
      if (!isValidId(body.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: body.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    // Assign full replacement payload, resetting omitted optional fields to schema defaults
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

// PATCH /api/books/:id - Partially update an existing book using find -> change -> save()
app.patch('/api/books/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format' });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, ...updates } = req.body || {};

    // Verify referenced author exists if author is being updated
    if (updates.author !== undefined) {
      if (!isValidId(updates.author)) {
        return res.status(400).json({ error: 'Invalid author ID format' });
      }
      const authorExists = await Author.exists({ _id: updates.author });
      if (!authorExists) {
        return res.status(400).json({ error: 'Referenced author does not exist' });
      }
    }

    // Automatically clear rating if read is explicitly toggled to false without setting rating to null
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

// DELETE /api/books/:id - Delete a book by ObjectId and return 204 No Content
app.delete('/api/books/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format' });
    }
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).send();
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// ==========================================
// STATISTICS ROUTE (/api/stats)
// ==========================================

// GET /api/stats - Compute live reading statistics directly from MongoDB
app.get('/api/stats', async (req, res, next) => {
  try {
    const books = await Book.find({}, 'read rating genre');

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
// ERROR HANDLING & SERVER STARTUP
// ==========================================

// 404 fallback for any unmatched /api route
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Four-parameter global error middleware logging internal errors and returning safe 500 JSON
app.use((err, req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Something went wrong' });
});

// Connect to MongoDB, ensure model indexes are ready, and start listening
async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');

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