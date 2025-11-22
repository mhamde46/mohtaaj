import { z } from 'zod';
import { ItemCondition, ItemStatus } from '@prisma/client';

// Create Item Schema
export const createItemSchema = z.object({
  body: z.object({
    title: z
      .string()
      .min(3, 'Title must be at least 3 characters')
      .max(200, 'Title must not exceed 200 characters')
      .trim(),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must not exceed 5000 characters')
      .trim(),
    categoryId: z.string().uuid('Invalid category ID'),
    condition: z
      .nativeEnum(ItemCondition, {
        errorMap: () => ({ message: 'Invalid condition' }),
      })
      .optional(),
    images: z
      .array(z.string().url('Invalid image URL'))
      .min(1, 'At least one image is required')
      .max(10, 'Maximum 5 images allowed'),
    city: z
      .string()
      .min(2, 'City must be at least 2 characters')
      .max(100, 'City must not exceed 100 characters')
      .trim(),
    geoLat: z
      .number()
      .min(-90, 'Invalid latitude')
      .max(90, 'Invalid latitude')
      .optional(),
    geoLng: z
      .number()
      .min(-180, 'Invalid longitude')
      .max(180, 'Invalid longitude')
      .optional(),
    price: z
      .number()
      .min(0, 'Price must be a positive number')
      .max(999999999.99, 'Price is too large')
      .optional(),
    isFree: z.boolean().default(true),
  }),
});

// Update Item Schema
export const updateItemSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid item ID'),
  }),
  body: z.object({
    title: z
      .string()
      .min(3, 'Title must be at least 3 characters')
      .max(200, 'Title must not exceed 200 characters')
      .trim()
      .optional(),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must not exceed 5000 characters')
      .trim()
      .optional(),
    categoryId: z.string().uuid('Invalid category ID').optional(),
    condition: z
      .nativeEnum(ItemCondition, {
        errorMap: () => ({ message: 'Invalid condition' }),
      })
      .optional(),
    images: z
      .array(z.string().url('Invalid image URL'))
      .min(1, 'At least one image is required')
      .max(10, 'Maximum 5 images allowed')
      .optional(),
    city: z
      .string()
      .min(2, 'City must be at least 2 characters')
      .max(100, 'City must not exceed 100 characters')
      .trim()
      .optional(),
    geoLat: z
      .number()
      .min(-90, 'Invalid latitude')
      .max(90, 'Invalid latitude')
      .optional(),
    geoLng: z
      .number()
      .min(-180, 'Invalid longitude')
      .max(180, 'Invalid longitude')
      .optional(),
    price: z
      .number()
      .min(0, 'Price must be a positive number')
      .max(999999999.99, 'Price is too large')
      .optional(),
    isFree: z.boolean().optional(),
    status: z
      .nativeEnum(ItemStatus, {
        errorMap: () => ({ message: 'Invalid status' }),
      })
      .optional(),
  }),
});

// Get Items with Filters Schema
export const getItemsSchema = z.object({
  query: z.object({
    page: z
      .string()
      .regex(/^\d+$/, 'Page must be a number')
      .transform(Number)
      .refine((val) => val >= 1, {
        message: 'Page must be at least 1',
      })
      .optional()
      .default('1'),
    limit: z
      .string()
      .regex(/^\d+$/, 'Limit must be a number')
      .transform(Number)
      .refine((val) => val >= 1 && val <= 100, {
        message: 'Limit must be between 1 and 100',
      })
      .optional()
      .default('20'),
    categoryId: z.string().uuid('Invalid category ID').optional(),
    condition: z
      .nativeEnum(ItemCondition, {
        errorMap: () => ({ message: 'Invalid condition' }),
      })
      .optional(),
    status: z
      .nativeEnum(ItemStatus, {
        errorMap: () => ({ message: 'Invalid status' }),
      })
      .optional(),
    city: z.string().trim().optional(),
    isFree: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
    isFeatured: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
    search: z.string().trim().optional(),
    sortBy: z
      .enum(['createdAt', 'views', 'favoritesCount', 'title'])
      .optional()
      .default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    minLat: z
      .string()
      .transform(Number)
      .refine((val) => val >= -90 && val <= 90, {
        message: 'Invalid latitude',
      })
      .optional(),
    maxLat: z
      .string()
      .transform(Number)
      .refine((val) => val >= -90 && val <= 90, {
        message: 'Invalid latitude',
      })
      .optional(),
    minLng: z
      .string()
      .transform(Number)
      .refine((val) => val >= -180 && val <= 180, {
        message: 'Invalid longitude',
      })
      .optional(),
    maxLng: z
      .string()
      .transform(Number)
      .refine((val) => val >= -180 && val <= 180, {
        message: 'Invalid longitude',
      })
      .optional(),
    minPrice: z
      .string()
      .transform(Number)
      .refine((val) => val >= 0, {
        message: 'Minimum price must be a positive number',
      })
      .optional(),
    maxPrice: z
      .string()
      .transform(Number)
      .refine((val) => val >= 0, {
        message: 'Maximum price must be a positive number',
      })
      .optional(),
  }),
});

// Get Single Item Schema
export const getItemSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid item ID'),
  }),
});

// Delete Item Schema
export const deleteItemSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid item ID'),
  }),
});

// Close Item Schema
export const closeItemSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid item ID'),
  }),
});

// Feature Item Schema (Admin only)
export const featureItemSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid item ID'),
  }),
  body: z.object({
    isFeatured: z.boolean(),
  }),
});

// Type exports
export type CreateItemInput = z.infer<typeof createItemSchema>['body'];
export type UpdateItemInput = z.infer<typeof updateItemSchema>['body'];
export type GetItemsQuery = z.infer<typeof getItemsSchema>['query'];
export type FeatureItemInput = z.infer<typeof featureItemSchema>['body'];
