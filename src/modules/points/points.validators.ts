import { z } from 'zod';
import { PointType } from '@prisma/client';

// Get Balance Schema (no body needed)
export const getBalanceSchema = z.object({});

// Get History Schema
export const getHistorySchema = z.object({
  query: z.object({
    page: z
      .string()
      .regex(/^\d+$/, 'Page must be a positive number')
      .transform(Number)
      .optional()
      .default('1'),
    limit: z
      .string()
      .regex(/^\d+$/, 'Limit must be a positive number')
      .transform(Number)
      .refine((val) => val >= 1 && val <= 100, {
        message: 'Limit must be between 1 and 100',
      })
      .optional()
      .default('20'),
    type: z
      .nativeEnum(PointType, {
        errorMap: () => ({ message: 'Invalid point type' }),
      })
      .optional(),
  }),
});

// Redeem Points Schema
export const redeemPointsSchema = z.object({
  body: z.object({
    redemptionType: z.enum(['feature_item', 'unlock_badge', 'boost_visibility'], {
      errorMap: () => ({
        message: 'Invalid redemption type. Must be: feature_item, unlock_badge, or boost_visibility',
      }),
    }),
    itemId: z.string().uuid('Invalid item ID').optional(),
    badgeId: z.string().uuid('Invalid badge ID').optional(),
    duration: z
      .number()
      .int('Duration must be an integer')
      .min(1, 'Duration must be at least 1 day')
      .max(30, 'Duration cannot exceed 30 days')
      .optional()
      .default(7),
  }).refine(
    (data) => {
      // Validate that required fields are present based on redemption type
      if (data.redemptionType === 'feature_item' && !data.itemId) {
        return false;
      }
      if (data.redemptionType === 'unlock_badge' && !data.badgeId) {
        return false;
      }
      return true;
    },
    {
      message: 'itemId is required for feature_item, badgeId is required for unlock_badge',
    }
  ),
});

// Admin: Add Points Schema
export const addPointsSchema = z.object({
  body: z.object({
    userId: z.string().uuid('Invalid user ID'),
    type: z.nativeEnum(PointType, {
      errorMap: () => ({ message: 'Invalid point type' }),
    }),
    amount: z
      .number()
      .int('Amount must be an integer')
      .min(1, 'Amount must be positive'),
    reason: z
      .string()
      .min(3, 'Reason must be at least 3 characters')
      .max(500, 'Reason must not exceed 500 characters'),
  }),
});

// Admin: Deduct Points Schema
export const deductPointsSchema = z.object({
  body: z.object({
    userId: z.string().uuid('Invalid user ID'),
    amount: z
      .number()
      .int('Amount must be an integer')
      .min(1, 'Amount must be positive'),
    reason: z
      .string()
      .min(3, 'Reason must be at least 3 characters')
      .max(500, 'Reason must not exceed 500 characters'),
  }),
});

// Type exports
export type GetHistoryQuery = z.infer<typeof getHistorySchema>['query'];
export type RedeemPointsInput = z.infer<typeof redeemPointsSchema>['body'];
export type AddPointsInput = z.infer<typeof addPointsSchema>['body'];
export type DeductPointsInput = z.infer<typeof deductPointsSchema>['body'];
