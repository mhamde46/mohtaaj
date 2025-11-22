import rateLimit from 'express-rate-limit';
import { env } from '../../config/env.config';
import { TooManyRequestsError } from '../../common/types/error.types';

/**
 * Global rate limiter - Applied to all routes
 * Protects against DDoS and brute force attacks
 */
export const rateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS, // Time window in milliseconds
  max: env.RATE_LIMIT_MAX_REQUESTS, // Max requests per window
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Use a more secure key generator based on IP and User-Agent
  keyGenerator: (req) => {
    return `${req.ip}-${req.headers['user-agent']}`;
  },
  handler: (req, res, next) => {
    next(new TooManyRequestsError('Too many requests from this device. Please try again later.'));
  },
  skip: (req) => {
    return env.NODE_ENV === 'test';
  },
  // Skip successful requests from counting towards limit
  skipSuccessfulRequests: false,
  // Skip failed requests from counting towards limit
  skipFailedRequests: false,
});

/**
 * Strict rate limiter for authentication endpoints
 * Prevents brute force attacks on login/register
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by IP for auth attempts
    return req.ip || 'unknown';
  },
  handler: (req, res, next) => {
    next(new TooManyRequestsError('Too many authentication attempts. Please try again in 15 minutes.'));
  },
  skip: (req) => {
    return env.NODE_ENV === 'test';
  },
  skipSuccessfulRequests: true, // Don't count successful logins
});

/**
 * Strict rate limiter for sensitive operations
 * Used for operations like password reset, email verification
 */
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 attempts per hour
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || 'unknown';
  },
  handler: (req, res, next) => {
    next(new TooManyRequestsError('Too many attempts. Please try again in 1 hour.'));
  },
  skip: (req) => {
    return env.NODE_ENV === 'test';
  },
});

/**
 * API rate limiter for general API endpoints
 * More lenient than auth limiter but still protective
 */
export const apiRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // If authenticated, use user ID; otherwise use IP
    const userId = (req as any).user?.id;
    return userId ? `user-${userId}` : `ip-${req.ip}`;
  },
  handler: (req, res, next) => {
    next(new TooManyRequestsError('Rate limit exceeded. Please slow down.'));
  },
  skip: (req) => {
    return env.NODE_ENV === 'test';
  },
});
