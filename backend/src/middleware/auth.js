import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import User from '../models/User.js';
import { JWT_SECRET } from '../config/jwt.js';

export async function protect(req, res, next) {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      return next(new AppError('Not authenticated. Please log in.', 401, 'UNAUTHENTICATED'));
    }
    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new AppError('User no longer exists.', 401, 'UNAUTHENTICATED'));
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token.', 401, 'INVALID_TOKEN'));
    }
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token expired. Please log in again.', 401, 'TOKEN_EXPIRED'));
    }
    next(err);
  }
}
