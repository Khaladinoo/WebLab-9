import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

export function sendUnauthorized(res, message = 'Authentication required') {
  return res
    .status(401)
    .set('WWW-Authenticate', 'Bearer')
    .json({ error: message });
}