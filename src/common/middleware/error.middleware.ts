import { Request, Response, NextFunction } from 'express';
import {
  AppError,
  ConflictError,
  ValidationError,
  NotFoundError,
  DatabaseError,
} from '../../common/types/error.types';
import { sendError } from '../../common/utils/response.util';
import logger from '../../config/logger.config';
import { env } from '../../config/env.config';

/**
 * Determines if error is operational (expected) or programming error (bug)
 */
const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

/**
 * Check if error is a Prisma error
 */
const isPrismaError = (error: Error): boolean => {
  return error.constructor.name.startsWith('PrismaClient');
};

/**
 * Handle Prisma-specific errors and convert to user-friendly messages
 */
const handlePrismaError = (error: any): AppError => {
  const errorName = error.constructor.name;

  // Known Prisma error codes
  if (error.code) {
    switch (error.code) {
      case 'P2002':
        // Unique constraint violation
        return new ConflictError(
          'A record with this value already exists. Please use a different value.'
        );
      case 'P2025':
        // Record not found
        return new NotFoundError('The requested resource was not found.');
      case 'P2003':
        // Foreign key constraint violation
        return new ValidationError(
          'Invalid reference. The related resource does not exist.'
        );
      case 'P2014':
        // Relation violation
        return new ValidationError(
          'Cannot perform this operation due to related records.'
        );
      default:
        // Other Prisma errors with codes
        return new DatabaseError(
          'Database operation failed. Please try again.',
          false // Non-operational
        );
    }
  }

  // Handle validation errors from Prisma (like negative skip)
  if (
    errorName === 'PrismaClientUnknownRequestError' ||
    errorName === 'PrismaClientValidationError'
  ) {
    // Check for common validation issues
    if (error.message.includes('skip argument')) {
      return new ValidationError('Invalid pagination parameters. Page must be a positive number.');
    }
    if (error.message.includes('Invalid value')) {
      return new ValidationError('Invalid input provided. Please check your request parameters.');
    }
  }

  // Default: treat as non-operational database error
  return new DatabaseError('Database operation failed. Please try again.', false);
};

/**
 * Global error handler middleware
 * Handles both operational and programming errors appropriately
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Don't expose error details if response already sent
  if (res.headersSent) {
    return next(err);
  }

  // Convert Prisma errors to AppError
  let error = err;
  if (isPrismaError(err)) {
    error = handlePrismaError(err);
  }

  // Handle operational errors (expected errors)
  if (error instanceof AppError && error.isOperational) {
    logger.warn({
      code: error.code,
      statusCode: error.statusCode,
      message: error.message,
      path: `${req.method} ${req.path}`,
      ip: req.ip,
      userId: (req as any).user?.id,
    }, 'Operational error occurred');

    sendError(
      res,
      error.code,
      error.message,
      error.statusCode,
      error.details,
      req
    );
    return;
  }

  // Handle programming errors (bugs) - these are serious
  logger.error({
    err: error,
    stack: error.stack,
    path: `${req.method} ${req.path}`,
    ip: req.ip,
    userId: (req as any).user?.id,
    body: req.body,
    query: req.query,
    params: req.params,
  }, 'CRITICAL: Non-operational error occurred');

  // In production, never expose internal error details
  const statusCode = 500;
  const message = env.NODE_ENV === 'production'
    ? 'An unexpected error occurred. Our team has been notified. Please try again later.'
    : error.message || 'Internal server error';

  const code = env.NODE_ENV === 'production'
    ? 'INTERNAL_ERROR'
    : error.name || 'INTERNAL_ERROR';

  sendError(
    res,
    code,
    message,
    statusCode,
    env.NODE_ENV === 'development'
      ? {
          stack: error.stack,
          name: error.name,
          message: error.message,
        }
      : undefined,
    req
  );

  // For non-operational errors, consider process termination in production
  if (!isOperationalError(error) && env.NODE_ENV === 'production') {
    logger.fatal({
      err: error,
      message: 'Non-operational error detected. Consider process restart.',
    }, 'Application stability compromised');

    // Optional: Exit process to allow process manager to restart
    // Uncomment if using PM2, Docker, or Kubernetes
    // setTimeout(() => {
    //   process.exit(1);
    // }, 1000);
  }
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  sendError(
    res,
    'ROUTE_NOT_FOUND',
    'The requested endpoint {{method}} {{path}} does not exist. Please check the API documentation.',
    404,
    undefined,
    req,
    {
      method: req.method,
      path: req.path,
    }
  );
};
