import { z } from 'zod';
import { ReportTargetType } from '@prisma/client';

// Create Report Schema
export const createReportSchema = z.object({
  body: z.object({
    targetType: z.nativeEnum(ReportTargetType, {
      errorMap: () => ({ message: 'Invalid target type. Must be item, user, or message' }),
    }),
    targetId: z.string().uuid('Invalid target ID'),
    reason: z
      .string()
      .min(10, 'Reason must be at least 10 characters')
      .max(1000, 'Reason must not exceed 1000 characters')
      .trim(),
  }),
});

// Get My Reports Query Schema
export const getMyReportsQuerySchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
});

// Type Exports
export type CreateReportInput = z.infer<typeof createReportSchema>['body'];
export type GetMyReportsQuery = z.infer<typeof getMyReportsQuerySchema>['query'];
