import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.config';
import { errorHandler, notFoundHandler } from './common/middleware/error.middleware';
import { requestLogger } from './common/middleware/logger.middleware';
import { rateLimiter } from './common/middleware/rate-limit.middleware';
import { languageMiddleware } from './common/middleware/language.middleware';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/users.routes';
import uploadRoutes from './modules/upload/upload.routes';
import itemRoutes from './modules/items/items.routes';
import categoryRoutes from './modules/categories/categories.routes';
import favoriteRoutes from './modules/favorites/favorites.routes';
import offerRoutes from './modules/offers/offers.routes';
import requestRoutes from './modules/requests/requests.routes';
import reportRoutes from './modules/reports/reports.routes';
import chatRoutes from './modules/chats/chats.routes';
import pointsRoutes from './modules/points/points.routes';
import badgesRoutes from './modules/badges/badges.routes';
import challengesRoutes from './modules/challenges/challenges.routes';
import adminRoutes from './modules/admin';
import notificationsRoutes from './modules/notifications/notifications.routes';

const createApp = (): Application => {
  const app = express();

  // Trust proxy - Important for rate limiting and getting real client IP
  // Set to 1 if behind a single reverse proxy (like Nginx or Cloudflare)
  app.set('trust proxy', 1);

  // Enhanced security headers with Helmet
  // Note: CSP is relaxed for mobile apps since they don't render HTML
  app.use(helmet({
    contentSecurityPolicy: false, // Disabled for mobile API - not serving HTML
    hsts: {
      maxAge: 31536000, // 1 year - Force HTTPS
      includeSubDomains: true,
      preload: true,
    },
    frameguard: {
      action: 'deny', // Prevent clickjacking
    },
    noSniff: true, // Prevent MIME type sniffing
    xssFilter: true, // Enable XSS filter
    referrerPolicy: {
      policy: 'no-referrer', // Don't leak referrer to external sites
    },
  }));

  // CORS configuration for Flutter mobile app
  // Mobile apps don't have an "origin" like web browsers
  app.use(cors({
    origin: (origin, callback) => {
      // Mobile apps don't send Origin header, or send 'null'
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin || origin === 'null') {
        return callback(null, true);
      }

      // Also allow whitelisted origins (for web admin panel if you have one)
      const allowedOrigins = env.CORS_ORIGIN;
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Reject other origins
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    maxAge: 86400, // 24 hours - Cache preflight requests
  }));

  // Body parser with size limits to prevent payload attacks
  app.use(express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
      // Additional JSON validation if needed
      try {
        JSON.parse(buf.toString());
      } catch (e) {
        throw new Error('Invalid JSON');
      }
    },
  }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Request logging
  app.use(requestLogger);

  // Language detection middleware (must be before routes)
  app.use(languageMiddleware);

  // Global rate limiting
  app.use(rateLimiter);

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: env.NODE_ENV,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/offers', offerRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/chats', chatRoutes);
  app.use('/api/points', pointsRoutes);
  app.use('/api/badges', badgesRoutes);
  app.use('/api/challenges', challengesRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationsRoutes);

  app.use(notFoundHandler);
  
  app.use(errorHandler);

  return app;
};

export default createApp;
