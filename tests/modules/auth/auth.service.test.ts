import {
  register,
  login,
  refreshTokens,
  logout,
  forgotPassword,
  checkResetCode,
  resetPassword,
  sendVerificationCode,
  verifyEmail,
  getVerificationStatus,
  isTokenBlacklisted,
  cleanupExpiredTokens,
} from '../../../src/modules/auth/auth.service';
import prisma from '../../../src/config/database.config';
import * as bcryptUtil from '../../../src/common/utils/bcrypt.util';
import * as jwtUtil from '../../../src/common/utils/jwt.util';
import * as emailUtil from '../../../src/common/utils/email.util';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    tokenBlacklist: {
      findUnique: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}));

jest.mock('../../../src/common/utils/bcrypt.util');
jest.mock('../../../src/common/utils/jwt.util');
jest.mock('../../../src/common/utils/email.util');
jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    USER_REGISTERED: 'USER_REGISTERED',
    USER_LOGIN: 'USER_LOGIN',
    EMAIL_VERIFIED: 'EMAIL_VERIFIED',
  },
}));

describe('Auth Service', () => {
  const mockUser = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    name: 'Test User',
    email: 'test@example.com',
    phone: '+1234567890',
    city: 'Test City',
    country: 'Test Country',
    avatarUrl: null,
    ratingAvg: 0,
    reputationScore: 0,
    isVerified: false,
    role: 'user',
    createdAt: new Date(),
    lastActive: new Date(),
    passwordHash: '$2b$10$hashedpassword',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerData = {
      name: 'Test User',
      email: 'test@example.com',
      phone: '+1234567890',
      password: 'password123',
      city: 'Test City',
      country: 'Test Country',
    };

    it('should successfully register a new user', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);
      (bcryptUtil.hashPassword as jest.Mock).mockResolvedValue('hashedPassword');
      (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);
      (jwtUtil.generateAccessToken as jest.Mock).mockReturnValue('accessToken');
      (jwtUtil.generateRefreshToken as jest.Mock).mockReturnValue('refreshToken');

      const result = await register(registerData);

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [
            { email: registerData.email },
            { phone: registerData.phone },
          ],
        },
      });
      expect(bcryptUtil.hashPassword).toHaveBeenCalledWith(registerData.password);
      expect(prisma.user.create).toHaveBeenCalled();
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
      expect(result.tokens.accessToken).toBe('accessToken');
      expect(result.tokens.refreshToken).toBe('refreshToken');
    });

    it('should throw ConflictError if user already exists', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);

      await expect(register(registerData)).rejects.toThrow(ConflictError);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login a user', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);
      (jwtUtil.generateAccessToken as jest.Mock).mockReturnValue('accessToken');
      (jwtUtil.generateRefreshToken as jest.Mock).mockReturnValue('refreshToken');

      const result = await login(loginData);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginData.email },
      });
      expect(bcryptUtil.comparePassword).toHaveBeenCalledWith(
        loginData.password,
        mockUser.passwordHash
      );
      expect(prisma.user.update).toHaveBeenCalled();
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
    });

    it('should throw UnauthorizedError if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(login(loginData)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError if password is invalid', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(false);

      await expect(login(loginData)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('refreshTokens', () => {
    const refreshToken = 'valid-refresh-token';

    it('should successfully refresh tokens', async () => {
      const mockPayload = { userId: mockUser.id, type: 'refresh', exp: Date.now() / 1000 + 3600 };
      (jwtUtil.verifyRefreshToken as jest.Mock).mockReturnValue(mockPayload);
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        role: mockUser.role,
      });
      (jwtUtil.generateAccessToken as jest.Mock).mockReturnValue('newAccessToken');
      (jwtUtil.generateRefreshToken as jest.Mock).mockReturnValue('newRefreshToken');
      (prisma.tokenBlacklist.create as jest.Mock).mockResolvedValue({});

      const result = await refreshTokens(refreshToken);

      expect(jwtUtil.verifyRefreshToken).toHaveBeenCalledWith(refreshToken);
      expect(result.accessToken).toBe('newAccessToken');
      expect(result.refreshToken).toBe('newRefreshToken');
    });

    it('should throw UnauthorizedError if token is blacklisted', async () => {
      const mockPayload = { userId: mockUser.id, type: 'refresh' };
      (jwtUtil.verifyRefreshToken as jest.Mock).mockReturnValue(mockPayload);
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockResolvedValue({ token: refreshToken });

      await expect(refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError if user not found', async () => {
      const mockPayload = { userId: mockUser.id, type: 'refresh' };
      (jwtUtil.verifyRefreshToken as jest.Mock).mockReturnValue(mockPayload);
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('logout', () => {
    const userId = mockUser.id;
    const accessToken = 'valid-access-token';
    const refreshToken = 'valid-refresh-token';

    it('should successfully logout user and blacklist tokens', async () => {
      const mockAccessPayload = { userId, type: 'access', exp: Date.now() / 1000 + 900 };
      const mockRefreshPayload = { userId, type: 'refresh', exp: Date.now() / 1000 + 604800 };

      (jwtUtil.verifyAccessToken as jest.Mock).mockReturnValue(mockAccessPayload);
      (jwtUtil.verifyRefreshToken as jest.Mock).mockReturnValue(mockRefreshPayload);
      (prisma.tokenBlacklist.create as jest.Mock).mockResolvedValue({});
      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);

      await logout(userId, accessToken, refreshToken);

      expect(prisma.tokenBlacklist.create).toHaveBeenCalledTimes(2);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { lastActive: expect.any(Date) },
      });
    });

    it('should logout even without refresh token', async () => {
      const mockAccessPayload = { userId, type: 'access', exp: Date.now() / 1000 + 900 };

      (jwtUtil.verifyAccessToken as jest.Mock).mockReturnValue(mockAccessPayload);
      (prisma.tokenBlacklist.create as jest.Mock).mockResolvedValue({});
      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);

      await logout(userId, accessToken);

      expect(prisma.tokenBlacklist.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('forgotPassword', () => {
    const forgotPasswordData = { email: 'test@example.com' };

    it('should send password reset code', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
      });
      (bcryptUtil.hashPassword as jest.Mock).mockResolvedValue('hashedResetCode');
      (prisma.user.update as jest.Mock).mockResolvedValue({});
      (emailUtil.sendEmail as jest.Mock).mockResolvedValue(true);

      await forgotPassword(forgotPasswordData);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: forgotPasswordData.email },
        select: { id: true, email: true },
      });
      expect(bcryptUtil.hashPassword).toHaveBeenCalled();
      expect(prisma.user.update).toHaveBeenCalled();
      expect(emailUtil.sendEmail).toHaveBeenCalled();
    });

    it('should not reveal if user does not exist', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(forgotPassword(forgotPasswordData)).resolves.not.toThrow();
      expect(emailUtil.sendEmail).not.toHaveBeenCalled();
    });

    it('should clear reset code if email sending fails', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
      });
      (bcryptUtil.hashPassword as jest.Mock).mockResolvedValue('hashedResetCode');
      (prisma.user.update as jest.Mock).mockResolvedValue({});
      (emailUtil.sendEmail as jest.Mock).mockRejectedValue(new Error('Email error'));

      await expect(forgotPassword(forgotPasswordData)).rejects.toThrow('email');
      expect(prisma.user.update).toHaveBeenCalledTimes(2); // Once to set, once to clear
    });
  });

  describe('checkResetCode', () => {
    const checkResetCodeData = {
      email: 'test@example.com',
      resetCode: '123456',
    };

    it('should validate reset code and return reset token', async () => {
      const futureDate = new Date(Date.now() + 600000);
      (prisma.user.findFirst as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        passwordResetCode: 'hashedResetCode',
      });
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (prisma.user.update as jest.Mock).mockResolvedValue({});

      const result = await checkResetCode(checkResetCodeData);

      expect(result).toHaveProperty('resetToken');
      expect(result).toHaveProperty('email', mockUser.email);
      expect(result).toHaveProperty('name', mockUser.name);
      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('should throw UnauthorizedError if user not found', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(checkResetCode(checkResetCodeData)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError if reset code is invalid', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        passwordResetCode: 'hashedResetCode',
      });
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(false);

      await expect(checkResetCode(checkResetCodeData)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('resetPassword', () => {
    const resetPasswordData = {
      resetToken: 'valid-reset-token',
      password: 'newPassword123',
    };

    it('should successfully reset password', async () => {
      const futureDate = new Date(Date.now() + 3600000);
      (prisma.user.findFirst as jest.Mock).mockResolvedValue({ id: mockUser.id });
      (bcryptUtil.hashPassword as jest.Mock).mockResolvedValue('newHashedPassword');
      (prisma.user.update as jest.Mock).mockResolvedValue({});

      await resetPassword(resetPasswordData);

      expect(bcryptUtil.hashPassword).toHaveBeenCalledWith(resetPasswordData.password);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: {
          passwordHash: 'newHashedPassword',
          passwordChangedAt: expect.any(Date),
          resetToken: null,
          resetTokenExpiry: null,
        },
      });
    });

    it('should throw UnauthorizedError if reset token is invalid', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(resetPassword(resetPasswordData)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('sendVerificationCode', () => {
    const sendVerificationData = { email: 'test@example.com' };

    it('should send verification code to user email', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
        emailVerifiedAt: null,
      });
      (bcryptUtil.hashPassword as jest.Mock).mockResolvedValue('hashedVerificationCode');
      (prisma.user.update as jest.Mock).mockResolvedValue({});
      (emailUtil.sendEmail as jest.Mock).mockResolvedValue(true);

      await sendVerificationCode(sendVerificationData);

      expect(prisma.user.update).toHaveBeenCalled();
      expect(emailUtil.sendEmail).toHaveBeenCalled();
    });

    it('should throw NotFoundError if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(sendVerificationCode(sendVerificationData)).rejects.toThrow(NotFoundError);
    });

    it('should throw error if email already verified', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
        emailVerifiedAt: new Date(),
      });

      await expect(sendVerificationCode(sendVerificationData)).rejects.toThrow('already verified');
    });
  });

  describe('verifyEmail', () => {
    const verifyEmailData = {
      email: 'test@example.com',
      verificationCode: '123456',
    };

    it('should successfully verify email', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
        emailVerificationCode: 'hashedCode',
        emailVerifiedAt: null,
      });
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (prisma.user.update as jest.Mock).mockResolvedValue({});

      await verifyEmail(verifyEmailData);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: {
          emailVerificationCode: null,
          emailVerificationExpires: null,
          emailVerifiedAt: expect.any(Date),
          isVerified: true,
        },
      });
    });

    it('should throw UnauthorizedError if verification code is invalid', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
        emailVerificationCode: 'hashedCode',
        emailVerifiedAt: null,
      });
      (bcryptUtil.comparePassword as jest.Mock).mockResolvedValue(false);

      await expect(verifyEmail(verifyEmailData)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('getVerificationStatus', () => {
    it('should return verification status', async () => {
      const userId = mockUser.id;
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        isVerified: true,
        emailVerifiedAt: new Date(),
      });

      const result = await getVerificationStatus(userId);

      expect(result).toHaveProperty('isVerified', true);
      expect(result).toHaveProperty('emailVerifiedAt');
    });

    it('should throw NotFoundError if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(getVerificationStatus('invalid-id')).rejects.toThrow(NotFoundError);
    });
  });

  describe('isTokenBlacklisted', () => {
    it('should return true if token is blacklisted', async () => {
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockResolvedValue({ token: 'blacklisted-token' });

      const result = await isTokenBlacklisted('blacklisted-token');

      expect(result).toBe(true);
    });

    it('should return false if token is not blacklisted', async () => {
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await isTokenBlacklisted('valid-token');

      expect(result).toBe(false);
    });

    it('should return false on error to avoid blocking valid requests', async () => {
      (prisma.tokenBlacklist.findUnique as jest.Mock).mockRejectedValue(new Error('DB error'));

      const result = await isTokenBlacklisted('any-token');

      expect(result).toBe(false);
    });
  });

  describe('cleanupExpiredTokens', () => {
    it('should delete expired tokens and return count', async () => {
      (prisma.tokenBlacklist.deleteMany as jest.Mock).mockResolvedValue({ count: 5 });

      const result = await cleanupExpiredTokens();

      expect(result).toBe(5);
      expect(prisma.tokenBlacklist.deleteMany).toHaveBeenCalledWith({
        where: {
          expiresAt: {
            lt: expect.any(Date),
          },
        },
      });
    });

    it('should return 0 on error', async () => {
      (prisma.tokenBlacklist.deleteMany as jest.Mock).mockRejectedValue(new Error('DB error'));

      const result = await cleanupExpiredTokens();

      expect(result).toBe(0);
    });
  });
});
