import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

export function sendUnauthorized(res, message = 'Authentication required') {
  return res
    .status(401)
    .set('WWW-Authenticate', 'Bearer')
    .json({ error: message });
}

export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
  });
  next();
}

export function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  next();
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendUnauthorized(res, 'Missing or invalid authorization token');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return sendUnauthorized(res, 'Missing or invalid authorization token');
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
      });
    } catch {
      return sendUnauthorized(res, 'Invalid or expired token');
    }

    if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
      return sendUnauthorized(res, 'Invalid token payload');
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      return sendUnauthorized(res, 'User no longer exists');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

