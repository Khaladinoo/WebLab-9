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

}