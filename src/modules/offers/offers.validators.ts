import { z } from 'zod';

// Create Offer Validator
export const createOfferSchema = z.object({
  body: z.object({
    itemId: z.string().uuid('Invalid item ID'),
    toUserId: z.string().uuid('Invalid recipient user ID'),
    note: z.string().min(1).max(1000).trim().optional(),
  }),
});

// Offer ID Param Validator
export const offerIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid offer ID'),
  }),
});

// Get Offers Query Validator
export const getOffersQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().default('1'),
    limit: z.string().optional().default('20'),
    status: z.enum(['pending', 'accepted', 'rejected', 'cancelled']).optional(),
  }),
});

// Type Inference
export type CreateOfferInput = z.infer<typeof createOfferSchema>['body'];
export type OfferIdParam = z.infer<typeof offerIdParamSchema>['params'];
export type GetOffersQuery = {
  page: number;
  limit: number;
  status?: 'pending' | 'accepted' | 'rejected' | 'cancelled';
};
