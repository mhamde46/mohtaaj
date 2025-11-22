import { z } from 'zod';

// Password validation: min 8 chars, at least one uppercase, one lowercase, one number, one special char
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[^A-Za-z0-9]/,
    'Password must contain at least one special character'
  );

// Phone validation: international format
const phoneSchema = z
  .string()
  .regex(
    /^\+?[1-9]\d{1,14}$/,
    'Phone number must be in valid international format'
  );

// Email validation
const emailSchema = z.string().email('Invalid email address');

// Register schema
export const registerSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name must not exceed 100 characters')
      .trim(),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    city: z
      .string()
      .min(2, 'City must be at least 2 characters long')
      .max(100, 'City must not exceed 100 characters')
      .trim(),
    country: z
      .string()
      .min(2, 'Country must be at least 2 characters long')
      .max(100, 'Country must not exceed 100 characters')
      .trim(),
  }),
});

// Login schema
export const loginSchema = z.object({
  body: z.object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required'),
  }),
});

// Refresh token schema
export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

// Forgot password schema
export const forgotPasswordSchema = z.object({
  body: z.object({
    email: emailSchema,
  }),
});

// Check reset code schema
export const checkResetCodeSchema = z.object({
  body: z.object({
    email: emailSchema,
    resetCode: z.string().min(1, 'Reset code is required'),
  }),
});

// Reset password schema
export const resetPasswordSchema = z.object({
  body: z.object({
    resetToken: z.string().min(1, 'Reset token is required'),
    password: passwordSchema,
    passwordConfirm: passwordSchema,
  }).refine((data) => data.password === data.passwordConfirm, {
    message: "Passwords don't match",
    path: ['passwordConfirm'],
  }),
});

// Send email verification code schema
export const sendVerificationCodeSchema = z.object({
  body: z.object({
    email: emailSchema,
  }),
});

// Verify email schema
export const verifyEmailSchema = z.object({
  body: z.object({
    email: emailSchema,
    verificationCode: z.string().min(1, 'Verification code is required'),
  }),
});

// Type exports for TypeScript
export type RegisterInput = z.infer<typeof registerSchema>['body'];
export type LoginInput = z.infer<typeof loginSchema>['body'];
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>['body'];
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>['body'];
export type CheckResetCodeInput = z.infer<typeof checkResetCodeSchema>['body'];
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>['body'];
export type SendVerificationCodeInput = z.infer<typeof sendVerificationCodeSchema>['body'];
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>['body'];
