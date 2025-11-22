import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.config';
import logger from '../../config/logger.config';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: {
    userId: string;
    role: string;
  };
}

/**
 * Socket.IO authentication middleware
 * Verifies JWT token from handshake auth or query
 */
export const socketAuthMiddleware = (socket: AuthenticatedSocket, next: (err?: Error) => void) => {
  try {
    // Get token from handshake auth or query
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.query?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      logger.warn({ socketId: socket.id }, 'Socket connection without token');
      return next(new Error('Authentication token required'));
    }

    // Verify token
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
      userId: string;
      role: string;
    };

    // Attach user info to socket
    socket.userId = decoded.userId;
    socket.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    logger.info(
      { socketId: socket.id, userId: decoded.userId },
      'Socket authenticated successfully'
    );

    next();
  } catch (error) {
    logger.error({ error, socketId: socket.id }, 'Socket authentication failed');
    next(new Error('Invalid authentication token'));
  }
};
