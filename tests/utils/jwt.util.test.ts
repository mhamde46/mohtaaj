import jwt from 'jsonwebtoken';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../src/common/utils/jwt.util';
import { UnauthorizedError } from '../../src/common/types/error.types';

describe('JWT Utility', () => {
  const userId = '123e4567-e89b-12d3-a456-426614174000';
  const role = 'user';

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const token = generateAccessToken(userId, role);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate token with correct payload', () => {
      const token = generateAccessToken(userId, role);
      const decoded = jwt.decode(token) as any;

      expect(decoded.userId).toBe(userId);
      expect(decoded.role).toBe(role);
      expect(decoded.type).toBe('access');
      expect(decoded.iss).toBe('mohtaaj-api');
      expect(decoded.aud).toBe('mohtaaj-client');
    });

    it('should generate different tokens for different users', () => {
      const token1 = generateAccessToken(userId, role);
      const token2 = generateAccessToken('different-user-id', role);

      expect(token1).not.toBe(token2);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken(userId);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should generate token with correct payload', () => {
      const token = generateRefreshToken(userId);
      const decoded = jwt.decode(token) as any;

      expect(decoded.userId).toBe(userId);
      expect(decoded.type).toBe('refresh');
      expect(decoded.iss).toBe('mohtaaj-api');
      expect(decoded.aud).toBe('mohtaaj-client');
      expect(decoded.role).toBeUndefined(); // Refresh tokens don't have role
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const token = generateAccessToken(userId, role);
      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe(userId);
      expect(decoded.role).toBe(role);
      expect(decoded.type).toBe('access');
    });

    it('should throw error for expired token', () => {
      const expiredToken = jwt.sign(
        { userId, role, type: 'access' },
        process.env.JWT_ACCESS_SECRET!,
        { expiresIn: '0s', issuer: 'mohtaaj-api', audience: 'mohtaaj-client' }
      );

      // Wait a moment to ensure token expires
      setTimeout(() => {
        expect(() => verifyAccessToken(expiredToken)).toThrow(UnauthorizedError);
      }, 100);
    });

    it('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => verifyAccessToken(invalidToken)).toThrow(UnauthorizedError);
    });

    it('should throw error for refresh token used as access token', () => {
      const refreshToken = generateRefreshToken(userId);

      expect(() => verifyAccessToken(refreshToken)).toThrow(UnauthorizedError);
    });

    it('should throw error for token with wrong secret', () => {
      const token = jwt.sign(
        { userId, role, type: 'access' },
        'wrong-secret',
        { expiresIn: '15m', issuer: 'mohtaaj-api', audience: 'mohtaaj-client' }
      );

      expect(() => verifyAccessToken(token)).toThrow(UnauthorizedError);
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const token = generateRefreshToken(userId);
      const decoded = verifyRefreshToken(token);

      expect(decoded.userId).toBe(userId);
      expect(decoded.type).toBe('refresh');
    });

    it('should throw error for expired token', () => {
      const expiredToken = jwt.sign(
        { userId, type: 'refresh' },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: '0s', issuer: 'mohtaaj-api', audience: 'mohtaaj-client' }
      );

      setTimeout(() => {
        expect(() => verifyRefreshToken(expiredToken)).toThrow(UnauthorizedError);
      }, 100);
    });

    it('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => verifyRefreshToken(invalidToken)).toThrow(UnauthorizedError);
    });

    it('should throw error for access token used as refresh token', () => {
      const accessToken = generateAccessToken(userId, role);

      expect(() => verifyRefreshToken(accessToken)).toThrow(UnauthorizedError);
    });
  });
});
