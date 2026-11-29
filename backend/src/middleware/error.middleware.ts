import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/ApiResponse';

export function errorHandler(
  err: Error & { statusCode?: number; code?: number },
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error('❌ Server error:', err.message);

  // Mongoose duplicate key
  if (err.code === 11000) {
    sendError(res, 'A record with these details already exists.', 409);
    return;
  }

  // Mongoose validation
  if (err.name === 'ValidationError') {
    sendError(res, err.message, 422);
    return;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    sendError(res, 'Invalid ID format.', 400);
    return;
  }

  const statusCode = err.statusCode ?? 500;
  const message =
    statusCode === 500 ? 'An unexpected server error occurred.' : err.message;

  sendError(res, message, statusCode);
}

export function notFound(req: Request, res: Response): void {
  sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}
