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

