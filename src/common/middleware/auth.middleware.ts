import { Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.util';
import { UnauthorizedError, ForbiddenError } from '../types/error.types';
import { IAuthenticatedRequest } from '../types/auth.types';
import { isTokenBlacklisted } from '../../modules/auth/auth.service';
import prisma from '../../config/database.config';

export const authenticate = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }
    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    // Check if token is blacklisted
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) {
      throw new UnauthorizedError('Token has been revoked');
    }

    const payload = verifyAccessToken(token);

    // Check if password was changed after token was issued
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { passwordChangedAt: true }
    });

    if (user?.passwordChangedAt && payload.iat) {
      // JWT iat is in seconds, convert to milliseconds for Date comparison
      const tokenIssuedAt = new Date(payload.iat * 1000);

      if (tokenIssuedAt < user.passwordChangedAt) {
        throw new UnauthorizedError('Token expired due to password change. Please login again.');
      }
    }

    req.user = {
      userId: payload.userId,
      role: payload.role || 'user',
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...allowedRoles: string[]) => {
  return (
    req: IAuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new ForbiddenError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const requireEmailVerification = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    // Get user's verification status
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { isVerified: true, emailVerifiedAt: true }
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (!user.isVerified || !user.emailVerifiedAt) {
      throw new ForbiddenError('Email verification required. Please verify your email to access this resource.');
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const requireAdmin = (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Admin access required');
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Check if user is suspended
 * Blocks suspended users from creating/modifying content
 */
export const checkSuspension = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    // Admins are never blocked by suspension
    if (req.user.role === 'admin') {
      return next();
    }

    // Check for active suspension
    const suspension = await prisma.userSuspension.findFirst({
      where: {
        userId: req.user.userId,
        active: true,
        OR: [
          { endDate: null }, // Permanent ban
          { endDate: { gte: new Date() } } // Temporary ban not expired yet
        ]
      },
      select: {
        reason: true,
        endDate: true,
        startDate: true,
      }
    });

    if (suspension) {
      const isPermanent = suspension.endDate === null;
      // Using translation keys with interpolated values for now
      const message = isPermanent
        ? `Your account is permanently suspended. Reason: ${suspension.reason}`
        : `Your account is suspended until ${suspension.endDate?.toISOString().split('T')[0]}. Reason: ${suspension.reason}`;

      throw new ForbiddenError(message);
    }

    next();
  } catch (error) {
    next(error);
  }
};
