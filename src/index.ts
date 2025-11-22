import { createServer } from 'http';
import { Server } from 'socket.io';
import createApp from './app';
import { env } from './config/env.config';
import logger from './config/logger.config';
import prisma from './config/database.config';
import { socketAuthMiddleware } from './common/middleware/socket.auth.middleware';
import { initializeChatSocket } from './socket/chat.socket';
import { initGameListeners } from './events';
import { startTokenCleanupJob } from './jobs/tokenCleanup.job';

const startServer = async (): Promise<void> => {
  try {
    await prisma.$connect();
    logger.info('✅ Database connected successfully');

    const app = createApp();
    const httpServer = createServer(app);

    // Initialize Socket.IO
    const io = new Server(httpServer, {
      cors: {
        origin: env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // Apply Socket.IO authentication middleware
    io.use(socketAuthMiddleware);

    // Initialize chat socket handlers
    initializeChatSocket(io);

    // Make io accessible throughout the app
    app.set('io', io);

    // Initialize game event listeners for gamification
    initGameListeners();
    logger.info('✅ Game event listeners initialized');

    // Start background jobs
    startTokenCleanupJob();
    logger.info('✅ Background jobs started');

    const server = httpServer.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
      logger.info(`📡 API available at http://localhost:${env.PORT}/api/${env.API_VERSION}`);
      logger.info(`🏥 Health check at http://localhost:${env.PORT}/health`);
      logger.info(`💬 WebSocket available at ws://localhost:${env.PORT}`);
    });

    const gracefulShutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received, shutting down gracefully...`);

      // Close Socket.IO connections
      io.close(() => {
        logger.info('Socket.IO connections closed');
      });

      server.close(async () => {
        logger.info('HTTP server closed');

        await prisma.$disconnect();
        logger.info('Database connection closed');

        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
      logger.error({ reason, promise }, 'Unhandled Rejection');
    });

    process.on('uncaughtException', (error: Error) => {
      logger.error({ err: error }, 'Uncaught Exception');
      process.exit(1);
    });

  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
};

startServer();
