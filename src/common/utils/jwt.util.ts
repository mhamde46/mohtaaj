import jwt from 'jsonwebtoken';
import { env } from '../../config/env.config';
import { UnauthorizedError } from '../types/error.types';
import { IJwtPayload } from '../types/auth.types';

export const generateAccessToken = (userId: string, role: string): string => {
  try {
    const payload: IJwtPayload = {
      userId,
      role,
      type: 'access',
    };

    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: '15m',
      issuer: 'mohtaaj-api',
      audience: 'mohtaaj-client',
    });
  } catch (error) {
    throw new Error('Failed to generate access token');
  }
};

export const generateRefreshToken = (userId: string): string => {
  try {
    const payload: IJwtPayload = {
      userId,
      type: 'refresh',
    };

    return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
      issuer: 'mohtaaj-api',
      audience: 'mohtaaj-client',
    });
  } catch (error) {
    throw new Error('Failed to generate refresh token');
  }
};

export const verifyAccessToken = (token: string): IJwtPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'mohtaaj-api',
      audience: 'mohtaaj-client',
    }) as IJwtPayload;

    if (decoded.type !== 'access') {
      throw new UnauthorizedError('Invalid token type');
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Access token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid access token');
    }
    throw error;
  }
};

export const verifyRefreshToken = (token: string): IJwtPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: 'mohtaaj-api',
      audience: 'mohtaaj-client',
    }) as IJwtPayload;

    if (decoded.type !== 'refresh') {
      throw new UnauthorizedError('Invalid token type');
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Refresh token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid refresh token');
    }
    throw error;
  }
};
