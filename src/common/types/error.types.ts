export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown> | undefined;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: Record<string, unknown> | undefined,
    isOperational: boolean = true
  ) {
    super(message);
    
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'The provided data is invalid. Please check your input and try again.', details?: Record<string, unknown> | undefined) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required. Please log in to access this resource.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'You do not have permission to access this resource.') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'The requested resource could not be found.') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'This resource already exists. Please use a different identifier.') {
    super(message, 409, 'CONFLICT');
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message: string = 'Too many requests. Please slow down and try again in a few moments.') {
    super(message, 429, 'TOO_MANY_REQUESTS');
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request. The server could not understand your request.', details?: Record<string, unknown>) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service temporarily unavailable. Please try again later.') {
    super(message, 503, 'SERVICE_UNAVAILABLE');
  }
}

/**
 * Database errors - Usually non-operational (programming errors)
 */
export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed. Please try again.', isOperational: boolean = false) {
    super(message, 500, 'DATABASE_ERROR', undefined, isOperational);
  }
}

/**
 * External service errors - Usually operational (service down)
 */
export class ExternalServiceError extends AppError {
  constructor(message: string = 'External service is unavailable. Please try again later.') {
    super(message, 503, 'EXTERNAL_SERVICE_ERROR', undefined, true);
  }
}