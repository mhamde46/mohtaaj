import { z } from 'zod';

// Create Request Validator
export const createRequestSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid('Invalid category ID'),
    title: z.string().min(3).max(200).trim(),
    description: z.string().min(10).max(2000).trim(),
    city: z.string().min(2).max(100).trim(),
  }),
});

// Update Request Validator
export const updateRequestSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid request ID'),
  }),
  body: z.object({
    categoryId: z.string().uuid('Invalid category ID').optional(),
    title: z.string().min(3).max(200).trim().optional(),
    description: z.string().min(10).max(2000).trim().optional(),
    city: z.string().min(2).max(100).trim().optional(),
    status: z.enum(['active', 'fulfilled', 'closed']).optional(),
  }),
});

// Request ID Param Validator
export const requestIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid request ID'),
  }),
});

// Get Requests Query Validator
export const getRequestsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().default('1'),
    limit: z.string().optional().default('20'),
    categoryId: z.string().uuid().optional(),
    city: z.string().optional(),
    status: z.enum(['active', 'fulfilled', 'closed']).optional(),
    search: z.string().optional(),
  }),
});

// Type Inference
export type CreateRequestInput = z.infer<typeof createRequestSchema>['body'];
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>['body'];
export type RequestIdParam = z.infer<typeof requestIdParamSchema>['params'];
export type GetRequestsQuery = {
  page: number;
  limit: number;
  categoryId?: string;
  city?: string;
  status?: 'active' | 'fulfilled' | 'closed';
  search?: string;
};
