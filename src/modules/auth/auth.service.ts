import crypto from 'crypto';
import prisma from '../../config/database.config';
import { hashPassword, comparePassword } from '../../common/utils/bcrypt.util';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
} from '../../common/utils/jwt.util';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} from '../../common/types/error.types';
import { ITokensResponse } from '../../common/types/auth.types';
import { emitGameEvent, GameEvents } from '../../events';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  CheckResetCodeInput,
  ResetPasswordInput,
  SendVerificationCodeInput,
  VerifyEmailInput,
} from './auth.validators';
import { sendEmail } from '../../common/utils/email.util';

export interface IUserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  avatarUrl: string | null;
  ratingAvg: number;
  reputationScore: number;
  isVerified: boolean;
  role: string;
  createdAt: Date;
  lastActive: Date;
}

export interface IAuthResponse {
  user: IUserResponse;
  tokens: ITokensResponse;
}

const sanitizeUser = (user: any): IUserResponse => {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    city: user.city,
    country: user.country,
    avatarUrl: user.avatarUrl,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
    reputationScore: user.reputationScore,
    isVerified: user.isVerified,
    role: user.role,
    createdAt: user.createdAt,
    lastActive: user.lastActive,
  };
};

export const register = async (data: RegisterInput): Promise<IAuthResponse> => {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email },
          { phone: data.phone }
        ]
      }
    });

    if (existingUser) {
      throw new ConflictError('User with this email or phone already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash: passwordHash,
        city: data.city,
        country: data.country,
        ratingAvg: 0.00,
        reputationScore: 0,
        isVerified: false,
        role: 'user',
        lastActive: new Date(),
      }
    });

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    emitGameEvent(GameEvents.USER_REGISTERED, {
      userId: user.id,
      email: user.email,
    }).catch((err) => console.error('Failed to emit USER_REGISTERED event:', err));

    return {
      user: sanitizeUser(user),
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  } catch (error) {
    if (error instanceof ConflictError) {
      throw error;
    }
    throw new Error('Failed to register user');
  }
};

export const login = async (data: LoginInput): Promise<IAuthResponse> => {
  try {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: data.email }
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await comparePassword(
      data.password,
      user.passwordHash
    );

    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Update last active
    await prisma.user.update({
      where: { id: user.id },
      data: { lastActive: new Date() }
    });

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);
    // Emit game event for gamification (async, non-blocking)
    emitGameEvent(GameEvents.USER_LOGIN, {
      userId: user.id,
      email: user.email,
    }).catch((err) => console.error('Failed to emit USER_LOGIN event:', err));

    return {
      user: sanitizeUser(user),
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new Error(error instanceof Error ? error.message : 'Failed to login user');
  }
};

export const refreshTokens = async (
  refreshToken: string
): Promise<ITokensResponse> => {
  try {
    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);

    // Check if refresh token is blacklisted
    const isBlacklisted = await isTokenBlacklisted(refreshToken);
    if (isBlacklisted) {
      throw new UnauthorizedError('Token has been revoked');
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true }
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    // Generate new tokens
    const newAccessToken = generateAccessToken(user.id, user.role);
    const newRefreshToken = generateRefreshToken(user.id);

    // Blacklist the old refresh token
    const expiresAt = payload.exp
      ? new Date(payload.exp * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // Default 30 days

    await prisma.tokenBlacklist.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: expiresAt,
      }
    }).catch(err => {
      // Log error but don't fail the refresh operation
      console.error('Failed to blacklist old refresh token:', err);
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new Error('Failed to refresh tokens');
  }
};

export const logout = async (
  userId: string,
  accessToken: string,
  refreshToken?: string
): Promise<void> => {
  try {
    // Verify and decode the access token to get expiration time
    const payload = verifyAccessToken(accessToken);

    // Calculate token expiration date from JWT exp claim
    const accessTokenExpiresAt = payload.exp
      ? new Date(payload.exp * 1000)
      : new Date(Date.now() + 15 * 60 * 1000); // Default 1 hour if exp not found

    // Blacklist access token
    await prisma.tokenBlacklist.create({
      data: {
        token: accessToken,
        userId: userId,
        expiresAt: accessTokenExpiresAt,
      }
    });

    // Blacklist refresh token if provided
    if (refreshToken) {
      try {
        const refreshPayload = verifyRefreshToken(refreshToken);
        const refreshTokenExpiresAt = refreshPayload.exp
          ? new Date(refreshPayload.exp * 1000)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // Default 30 days

        await prisma.tokenBlacklist.create({
          data: {
            token: refreshToken,
            userId: userId,
            expiresAt: refreshTokenExpiresAt,
          }
        });
      } catch (err) {
        // Log error but don't fail logout if refresh token blacklisting fails
        console.error('Failed to blacklist refresh token during logout:', err);
      }
    }

    // Update last active
    await prisma.user.update({
      where: { id: userId },
      data: { lastActive: new Date() }
    });
  } catch (error) {
    throw new Error('Failed to logout');
  }
};

export const forgotPassword = async (
  data: ForgotPasswordInput
): Promise<void> => {
  try {
    // 1) Get user based on POSTed email
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true, email: true }
    });

    if (!user) {
      // Don't reveal that user doesn't exist for security
      return;
    }

    // 2) Generate the random reset code (6-digit code)
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash the reset code before storing
    const hashedResetCode = await hashPassword(resetCode);
    const resetCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save hashed reset code to database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetCode: hashedResetCode,
        passwordResetExpires: resetCodeExpiry
      }
    });

    console.log(resetCode)
    // 3) Send it to user's email
    const message = `Forgot your password? Submit Your password reset code ${resetCode}.\nIf you didn't forget your password, please ignore this email!`;

    try {
      // Sending the code by email
      await sendEmail({
        email: user.email,
        subject: 'Your password reset code (valid for 10 min)',
        message,
      });
    } catch (err) {
      // If email sending fails, clear the reset code
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetCode: null,
          passwordResetExpires: null
        }
      });
      throw new Error('Error sending email. Please try again later.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('email')) {
      throw error;
    }
    throw new Error('Failed to process forgot password request');
  }
};

export const checkResetCode = async (
  data: CheckResetCodeInput
): Promise<{ resetToken: string; email: string; name: string }> => {
  try {
    const { email, resetCode } = data;

    // Find user with valid reset code
    const user = await prisma.user.findFirst({
      where: {
        email,
        passwordResetExpires: {
          gt: new Date()
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        passwordResetCode: true
      }
    });

    if (!user || !user.passwordResetCode) {
      throw new UnauthorizedError('Invalid or expired reset code');
    }

    // Verify the reset code
    const isCodeValid = await comparePassword(resetCode, user.passwordResetCode);

    if (!isCodeValid) {
      throw new UnauthorizedError('Invalid or expired reset code');
    }

    // Generate reset token for the next step
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 1 hour

    // Clear reset code and set reset token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetCode: null,
        resetToken: resetTokenHash,
        resetTokenExpiry: resetTokenExpiry
      }
    });

    return {
      resetToken,
      email: user.email,
      name: user.name
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new Error('Failed to verify reset code');
  }
};

export const resetPassword = async (
  data: ResetPasswordInput
): Promise<void> => {
  try {
    // 1) Get user based on the token
    const hashedToken = crypto
      .createHash('sha256')
      .update(data.resetToken)
      .digest('hex');

    // Find user with valid reset token
    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashedToken,
        resetTokenExpiry: {
          gt: new Date()
        }
      },
      select: { id: true }
    });

    // 2) If token has not expired, and there is user, set the new password
    if (!user) {
      throw new UnauthorizedError('Invalid or expired reset token');
    }

    // Hash new password
    const newPasswordHash = await hashPassword(data.password);

    // Update password and clear reset token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt: new Date(),
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    // 3) Password reset successful
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new Error('Failed to reset password');
  }
};

// Helper function to check if token is blacklisted
export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  try {
    const blacklistedToken = await prisma.tokenBlacklist.findUnique({
      where: { token }
    });

    return blacklistedToken !== null;
  } catch (error) {
    // If there's an error checking, assume token is not blacklisted
    // to avoid blocking valid requests
    return false;
  }
};

// Cleanup function to remove expired tokens (run this periodically with a cron job)
export const cleanupExpiredTokens = async (): Promise<number> => {
  try {
    const result = await prisma.tokenBlacklist.deleteMany({
      where: {
        expiresAt: {
          lt: new Date()
        }
      }
    });

    return result.count;
  } catch (error) {
    console.error('Failed to cleanup expired tokens:', error);
    return 0;
  }
};

// Email verification functions
export const sendVerificationCode = async (
  data: SendVerificationCodeInput
): Promise<void> => {
  try {
    // 1) Get user based on POSTed email
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true, email: true, emailVerifiedAt: true }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Check if email is already verified
    if (user.emailVerifiedAt) {
      throw new Error('Email is already verified');
    }

    // 2) Generate the random verification code (6-digit code)
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash the verification code before storing
    const hashedVerificationCode = await hashPassword(verificationCode);
    const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save hashed verification code to database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationCode: hashedVerificationCode,
        emailVerificationExpires: verificationCodeExpiry
      }
    });

    // 3) Send it to user's email
    const message = `Welcome! Please verify your email address with this code: ${verificationCode}.\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email.`;

    console.log(`Verification code for ${user.email}: ${verificationCode}`);

    try {
      // Sending the code by email
      await sendEmail({
        email: user.email,
        subject: 'Verify your email address',
        message,
      });
    } catch (err) {
      // If email sending fails, clear the verification code
      await prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerificationCode: null,
          emailVerificationExpires: null
        }
      });
      throw new Error('Error sending email. Please try again later.');
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    if (error instanceof Error && (error.message.includes('email') || error.message.includes('verified'))) {
      throw error;
    }
    throw new Error('Failed to send verification code');
  }
};

export const verifyEmail = async (
  data: VerifyEmailInput
): Promise<void> => {
  try {
    const { email, verificationCode } = data;

    // Find user with valid verification code
    const user = await prisma.user.findFirst({
      where: {
        email,
        emailVerificationExpires: {
          gt: new Date()
        }
      },
      select: {
        id: true,
        email: true,
        emailVerificationCode: true,
        emailVerifiedAt: true
      }
    });

    if (!user) {
      throw new UnauthorizedError('Invalid or expired verification code');
    }

    // Check if already verified
    if (user.emailVerifiedAt) {
      throw new Error('Email is already verified');
    }

    if (!user.emailVerificationCode) {
      throw new UnauthorizedError('Invalid or expired verification code');
    }

    // Verify the verification code
    const isCodeValid = await comparePassword(verificationCode, user.emailVerificationCode);

    if (!isCodeValid) {
      throw new UnauthorizedError('Invalid or expired verification code');
    }

    // Mark email as verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationCode: null,
        emailVerificationExpires: null,
        emailVerifiedAt: new Date(),
        isVerified: true
      }
    });

    // Emit game event for gamification (async, non-blocking)
    emitGameEvent(GameEvents.EMAIL_VERIFIED, {
      userId: user.id,
      email: user.email,
    }).catch((err) => console.error('Failed to emit EMAIL_VERIFIED event:', err));
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    if (error instanceof Error && error.message.includes('verified')) {
      throw error;
    }
    throw new Error('Failed to verify email');
  }
};

export const getVerificationStatus = async (
  userId: string
): Promise<{ isVerified: boolean; emailVerifiedAt: Date | null }> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        isVerified: true,
        emailVerifiedAt: true
      }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      isVerified: user.isVerified,
      emailVerifiedAt: user.emailVerifiedAt
    };
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    throw new Error('Failed to get verification status');
  }
};