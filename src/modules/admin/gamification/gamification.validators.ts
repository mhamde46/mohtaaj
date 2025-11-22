import { z } from 'zod';
import { BadgeType } from '@prisma/client';

// Point Rule Validators
export const createPointRuleSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
    eventType: z.string().min(1, 'Event type is required').max(50, 'Event type must be less than 50 characters'),
    points: z.number({ required_error: 'Points are required' }).int().min(1, 'Points must be at least 1'),
    description: z.string().max(500, 'Description must be less than 500 characters').optional(),
    maxPerDay: z.number().int().min(1, 'Max per day must be at least 1').optional(),
  }),
});

export const updatePointRuleSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    eventType: z.string().min(1).max(50).optional(),
    points: z.number().int().min(1).optional(),
    description: z.string().max(500).optional(),
    maxPerDay: z.number().int().min(1).nullable().optional(),
    active: z.boolean().optional(),
  }),
});

// Badge Rule Validators
export const createBadgeRuleSchema = z.object({
  body: z.object({
    badgeId: z.string({ required_error: 'Badge ID is required' }).uuid('Badge ID must be a valid UUID'),
    type: z.nativeEnum(BadgeType, { required_error: 'Type is required' }),
    criteria: z.record(z.any(), { required_error: 'Criteria is required' }),
    pointCost: z.number().int().min(1, 'Point cost must be at least 1').optional(),
  }),
});

export const updateBadgeRuleSchema = z.object({
  body: z.object({
    type: z.nativeEnum(BadgeType).optional(),
    criteria: z.record(z.any()).optional(),
    pointCost: z.number().int().min(1).nullable().optional(),
    active: z.boolean().optional(),
  }),
});

// Challenge Validators
export const createChallengeSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters'),
    description: z.string().max(500, 'Description must be less than 500 characters').optional(),
    eventType: z.string().min(1, 'Event type is required').max(50, 'Event type must be less than 50 characters'),
    targetCount: z.number({ required_error: 'Target count is required' }).int().min(1, 'Target count must be at least 1'),
    rewardPoints: z.number({ required_error: 'Reward points are required' }).int().min(1, 'Reward points must be at least 1'),
    rewardBadgeId: z.string().uuid('Reward badge ID must be a valid UUID').optional(),
    weekNumber: z.number({ required_error: 'Week number is required' }).int().min(1, 'Week number must be at least 1'),
    startDate: z.string({ required_error: 'Start date is required' }).datetime('Start date must be a valid ISO 8601 date'),
    endDate: z.string({ required_error: 'End date is required' }).datetime('End date must be a valid ISO 8601 date'),
  }),
});

export const updateChallengeSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(500).optional(),
    eventType: z.string().min(1).max(50).optional(),
    targetCount: z.number().int().min(1).optional(),
    rewardPoints: z.number().int().min(1).optional(),
    rewardBadgeId: z.string().uuid().nullable().optional(),
    weekNumber: z.number().int().min(1).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    active: z.boolean().optional(),
  }),
});

export const cloneChallengeSchema = z.object({
  body: z.object({
    weekNumber: z.number({ required_error: 'Week number is required' }).int().min(1, 'Week number must be at least 1'),
    startDate: z.string({ required_error: 'Start date is required' }).datetime('Start date must be a valid ISO 8601 date'),
    endDate: z.string({ required_error: 'End date is required' }).datetime('End date must be a valid ISO 8601 date'),
  }),
});

export type CreatePointRuleInput = z.infer<typeof createPointRuleSchema>;
export type UpdatePointRuleInput = z.infer<typeof updatePointRuleSchema>;
export type CreateBadgeRuleInput = z.infer<typeof createBadgeRuleSchema>;
export type UpdateBadgeRuleInput = z.infer<typeof updateBadgeRuleSchema>;
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
export type UpdateChallengeInput = z.infer<typeof updateChallengeSchema>;
export type CloneChallengeInput = z.infer<typeof cloneChallengeSchema>;
