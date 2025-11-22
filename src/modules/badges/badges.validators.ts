import { z } from 'zod';

// Get All Badges Schema (no body or query needed)
export const getAllBadgesSchema = z.object({});

// Get User Badges Schema (no body or query needed)
export const getUserBadgesSchema = z.object({});

// Badge Criteria Schemas (for validation)
const verifiedUserCriteriaSchema = z.object({
  type: z.literal('verified_user'),
  emailVerified: z.literal(true),
});

const earlyAdopterCriteriaSchema = z.object({
  type: z.literal('early_adopter'),
  joinedBeforeDate: z.string().datetime(),
});

const trustedMemberCriteriaSchema = z.object({
  type: z.literal('trusted_member'),
  minDonations: z.number().int().min(1).max(1000),
  minRatingAvg: z.number().min(0).max(5),
});

const neighborhoodHeroCriteriaSchema = z.object({
  type: z.literal('neighborhood_hero'),
  minLocalDonations: z.number().int().min(1).max(1000),
});

const superSwapperCriteriaSchema = z.object({
  type: z.literal('super_swapper'),
  minSwaps: z.number().int().min(1).max(1000),
});

const badgeCriteriaSchema = z.discriminatedUnion('type', [
  verifiedUserCriteriaSchema,
  earlyAdopterCriteriaSchema,
  trustedMemberCriteriaSchema,
  neighborhoodHeroCriteriaSchema,
  superSwapperCriteriaSchema,
]);

// Admin: Create Badge Schema
export const createBadgeSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(3, 'Badge name must be at least 3 characters')
      .max(100, 'Badge name must not exceed 100 characters'),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(500, 'Description must not exceed 500 characters')
      .nullable()
      .optional(),
    iconUrl: z
      .string()
      .url('Icon URL must be a valid URL')
      .nullable()
      .optional(),
  }),
});

// Admin: Update Badge Schema
export const updateBadgeSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(3, 'Badge name must be at least 3 characters')
      .max(100, 'Badge name must not exceed 100 characters')
      .optional(),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(500, 'Description must not exceed 500 characters')
      .nullable()
      .optional(),
    iconUrl: z
      .string()
      .url('Icon URL must be a valid URL')
      .nullable()
      .optional(),
    criteria: badgeCriteriaSchema.optional(),
  }),
});

// Admin: Delete Badge Schema (no body needed)
export const deleteBadgeSchema = z.object({});

// Type exports
export type GetAllBadgesQuery = z.infer<typeof getAllBadgesSchema>;
export type GetUserBadgesQuery = z.infer<typeof getUserBadgesSchema>;
export type CreateBadgeInput = z.infer<typeof createBadgeSchema>['body'];
export type UpdateBadgeInput = z.infer<typeof updateBadgeSchema>['body'];
