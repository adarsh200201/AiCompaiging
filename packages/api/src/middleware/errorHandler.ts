import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
  code?: string;
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational ?? false;

  logger.error(`[${statusCode}] ${err.message}`, {
    stack: err.stack,
    code: err.code,
  });

  if (!isOperational) {
    // Programming or unknown errors - don't leak details
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
    return;
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'ERROR',
      message: err.message,
    },
  });
}

// Helper to create operational errors
export function createError(
  message: string,
  statusCode: number,
  code?: string,
): AppError {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.isOperational = true;
  error.code = code;
  return error;
}
