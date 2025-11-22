import { Request, Response, NextFunction } from 'express';

/**
 * Async handler to wrap async route handlers
 * Catches any errors and passes them to the error middleware
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
