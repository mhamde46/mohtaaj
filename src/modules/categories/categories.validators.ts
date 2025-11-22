import { z } from 'zod';

// Create Category Schema
export const createCategorySchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must not exceed 100 characters')
      .trim(),
    slug: z
      .string()
      .min(2, 'Slug must be at least 2 characters')
      .max(100, 'Slug must not exceed 100 characters')
      .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens')
      .trim(),
    description: z.string().max(500, 'Description must not exceed 500 characters').trim().optional(),
    iconUrl: z.string().url('Invalid icon URL').optional(),
    parentId: z.string().uuid('Invalid parent category ID').optional(),
    sortOrder: z.number().int().min(0).optional().default(0),
  }),
});

// Update Category Schema
export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
  body: z.object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must not exceed 100 characters')
      .trim()
      .optional(),
    slug: z
      .string()
      .min(2, 'Slug must be at least 2 characters')
      .max(100, 'Slug must not exceed 100 characters')
      .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens')
      .trim()
      .optional(),
    description: z.string().max(500, 'Description must not exceed 500 characters').trim().optional(),
    iconUrl: z.string().url('Invalid icon URL').optional(),
    parentId: z.string().uuid('Invalid parent category ID').nullable().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

// Get Categories Schema
export const getCategoriesSchema = z.object({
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
      .default('50'),
    parentId: z.string().uuid('Invalid parent category ID').optional(),
    isActive: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
    search: z.string().trim().optional(),
  }),
});

// Get Single Category Schema
export const getCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
});

// Get Category by Slug Schema
export const getCategoryBySlugSchema = z.object({
  params: z.object({
    slug: z.string().min(2, 'Invalid slug'),
  }),
});

// Delete Category Schema
export const deleteCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
});

// Type exports
export type CreateCategoryInput = z.infer<typeof createCategorySchema>['body'];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>['body'];
export type GetCategoriesQuery = z.infer<typeof getCategoriesSchema>['query'];
