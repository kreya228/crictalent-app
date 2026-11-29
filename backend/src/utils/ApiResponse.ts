import { Response } from 'express';

export interface ApiSuccess<T = unknown> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: string[];
}

export function sendSuccess<T>(
  res: Response,
  message: string,
  data: T,
  statusCode = 200,
): void {
  res.status(statusCode).json({ success: true, message, data } as ApiSuccess<T>);
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 400,
  errors?: string[],
): void {
  const body: ApiError = { success: false, message };
  if (errors && errors.length > 0) body.errors = errors;
  res.status(statusCode).json(body);
}
