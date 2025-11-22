import { z } from 'zod';

// Add/Remove Favorite Validator
export const favoriteItemParamSchema = z.object({
  params: z.object({
    itemId: z.string().uuid('Invalid item ID'),
  }),
});

// Get User Favorites Query Validator
export const getUserFavoritesSchema = z.object({
  query: z.object({
    page: z.string().optional().default('1'),
    limit: z.string().optional().default('20'),
  }),
});

// Type Inference
export type FavoriteItemParam = z.infer<typeof favoriteItemParamSchema>['params'];
export type GetUserFavoritesQuery = {
  page: number;
  limit: number;
};
