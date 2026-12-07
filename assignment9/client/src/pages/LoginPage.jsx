import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
    const {user, token, login, register, sessionMessage, clearSessionMessage } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState([]);

  const destination = location.state?.from?.pathname || '/books';
  if (token && user) {
    return <Navigate to={destination} replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError(null);
    setErrorDetails([]);
    clearSessionMessage();
  }
}