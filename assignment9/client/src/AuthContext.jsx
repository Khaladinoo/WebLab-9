import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from './api/auth.js';
import { setAuthToken, setUnauthorizedHandler } from './api/request.js';

const STORAGE_KEY = 'readinglist_session';
const AuthContext = createContext(null);

// Read stored session synchronously so the token is available before the first request on reload
function loadInitialSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw);
    if (parsed?.token && parsed?.user) {
      setAuthToken(parsed.token);
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  setAuthToken(null);
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(loadInitialSession);
  const [sessionMessage, setSessionMessage] = useState('');

  const persistSession = useCallback((nextSession) => {
    setSession(nextSession);
    if (nextSession.token && nextSession.user) {
      setAuthToken(nextSession.token);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ token: nextSession.token, user: nextSession.user })
      );
    } else {
      setAuthToken(null);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  // Register global 401 handler to clear expired session and redirect to /login
  useEffect(() => {
    setUnauthorizedHandler(() => {
      persistSession({ token: null, user: null });
      setSessionMessage('Your session has expired');
      navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, persistSession]);

  const login = useCallback(
    async (email, password) => {
      const { token, user } = await loginUser(email, password);
      setSessionMessage('');
      persistSession({ token, user });
      return user;
    },
    [persistSession]
  );

  // Register a new account and automatically sign the user in
  const register = useCallback(
    async (email, password) => {
      await registerUser(email, password);
      const { token, user } = await loginUser(email, password);
      setSessionMessage('');
      persistSession({ token, user });
      return user;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setSessionMessage('');
    persistSession({ token: null, user: null });
    navigate('/login', { replace: true });
  }, [navigate, persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage(''),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}