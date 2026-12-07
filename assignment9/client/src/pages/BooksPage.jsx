import { useState, useEffect, useCallback } from 'react';
import {
  fetchBooks,
  fetchStats,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
} from '../api/books.js';
import { fetchAuthors, createAuthor, deleteAuthor } from '../api/authors.js';
import { useAuth } from '../AuthContext.jsx';
import StatsPanel from '../components/StatsPanel.jsx';
import BookForm from '../components/BookForm.jsx';
import BookItem from '../components/BookItem.jsx';

const PAGE_LIMIT = 5;

export default function BooksPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);

  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [editingBook, setEditingBook] = useState(null);

  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorBorn, setNewAuthorBorn] = useState('');
  const [authorBusy, setAuthorBusy] = useState(false);
  const [authorError, setAuthorError] = useState(null);

  const loadAuthorsAndStats = useCallback(async (signal) => {
    const [authorsData, statsData] = await Promise.all([
      fetchAuthors(signal),
      fetchStats(signal),
    ]);
    setAuthors(authorsData);
    setStats(statsData);
  }, []);

  const loadBooks = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const { data, totalCount } = await fetchBooks(
          {
            q: q.trim(),
            genre,
            read: readFilter,
            author: authorFilter,
            sort,
            order,
            limit: PAGE_LIMIT,
            page,
          },
          signal
        );
        setBooks(data);
        setTotalBooks(totalCount ?? data.length);
      } catch (err) {
        if (err.name !== 'AbortError' && err.status !== 401) {
          setError(err.message || 'Failed to load books');
        }
      } finally {
        setLoading(false);
      }
    },
    [q, genre, readFilter, authorFilter, sort, order, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAuthorsAndStats(controller.signal).catch((err) => {
      if (err.name !== 'AbortError' && err.status !== 401) {
        setError(err.message || 'Failed to load initial data');
      }
    });
    return () => controller.abort();
  }, [loadAuthorsAndStats]);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal);
    return () => controller.abort();
  }, [loadBooks]);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  async function handleAddAuthor(e) {
    e.preventDefault();
    setAuthorBusy(true);
    setAuthorError(null);
    try {
      const payload = {
        name: newAuthorName,
        ...(newAuthorBorn !== '' ? { born: Number(newAuthorBorn) } : {}),
      };
      await createAuthor(payload);
      setNewAuthorName('');
      setNewAuthorBorn('');
      await loadAuthorsAndStats();
    } catch (err) {
      const detailsText = err.details?.length ? `: ${err.details.join(', ')}` : '';
      setAuthorError(`${err.message}${detailsText}`);
    } finally {
      setAuthorBusy(false);
    }
  }

  async function handleSaveBook(payload, id) {
    if (id) {
      await updateBook(id, payload);
      setEditingBook(null);
    } else {
      await createBook(payload);
    }
    await Promise.all([loadBooks(), loadAuthorsAndStats()]);
  }

  async function handleToggleRead(book) {
    setBusy(true);
    setError(null);
    try {
      await patchBook(book.id, { read: !book.read });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError(err.message || 'Failed to update book');
    } finally {
      setBusy(false);
    }
  }

  async function handleRateBook(id, rating) {
    setBusy(true);
    setError(null);
    try {
      await patchBook(id, { rating });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError(err.message || 'Failed to update rating');
    } finally {
      setBusy(false);
    }
  }
}