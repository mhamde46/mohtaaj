import { Router } from 'express';
import * as categoryController from './categories.controller';
import { validate } from '../../common/middleware/validation.middleware';
import { authenticate, authorize } from '../../common/middleware/auth.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
  getCategoriesSchema,
  getCategorySchema,
  getCategoryBySlugSchema,
  deleteCategorySchema,
} from './categories.validators';

const router = Router();

/**
 * @route   POST /api/categories
 * @desc    Create a new category
 * @access  Private (Admin only)
 */
router.post(
  '/',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(createCategorySchema),
  categoryController.createCategoryController
);

/**
 * @route   GET /api/categories
 * @desc    Get all categories with filters and pagination
 * @access  Public
 */
router.get(
  '/',
  rateLimiter,
  validate(getCategoriesSchema),
  categoryController.getCategoriesController
);

/**
 * @route   GET /api/categories/tree
 * @desc    Get categories tree structure
 * @access  Public
 */
router.get(
  '/tree',
  rateLimiter,
  categoryController.getCategoriesTreeController
);

/**
 * @route   GET /api/categories/popular
 * @desc    Get popular categories by item count
 * @access  Public
 */
router.get(
  '/popular',
  rateLimiter,
  categoryController.getPopularCategoriesController
);

/**
 * @route   GET /api/categories/slug/:slug
 * @desc    Get single category by slug
 * @access  Public
 */
router.get(
  '/slug/:slug',
  rateLimiter,
  validate(getCategoryBySlugSchema),
  categoryController.getCategoryBySlugController
);

/**
 * @route   GET /api/categories/:id
 * @desc    Get single category by ID
 * @access  Public
 */
router.get(
  '/:id',
  rateLimiter,
  validate(getCategorySchema),
  categoryController.getCategoryByIdController
);

/**
 * @route   PATCH /api/categories/:id
 * @desc    Update category
 * @access  Private (Admin only)
 */
router.patch(
  '/:id',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(updateCategorySchema),
  categoryController.updateCategoryController
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete category
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(deleteCategorySchema),
  categoryController.deleteCategoryController
);

export default router;
