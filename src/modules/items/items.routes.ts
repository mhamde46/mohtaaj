import { Router } from 'express';
import * as itemController from './items.controller';
import { validate } from '../../common/middleware/validation.middleware';
import { authenticate, authorize, checkSuspension } from '../../common/middleware/auth.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  createItemSchema,
  updateItemSchema,
  getItemsSchema,
  getItemSchema,
  deleteItemSchema,
  closeItemSchema,
  featureItemSchema,
} from './items.validators';

const router = Router();

/**
 * @route   POST /api/items
 * @desc    Create a new item
 * @access  Private (Authenticated users, not suspended)
 */
router.post(
  '/',
  rateLimiter,
  authenticate,
  checkSuspension,
  validate(createItemSchema),
  itemController.createItemController
);

/**
 * @route   GET /api/items
 * @desc    Get all items with filters, search, and pagination
 * @access  Public
 */
router.get(
  '/',
  rateLimiter,
  validate(getItemsSchema),
  itemController.getItemsController
);

/**
 * @route   GET /api/items/featured
 * @desc    Get featured items
 * @access  Public
 */
router.get(
  '/featured',
  rateLimiter,
  itemController.getFeaturedItemsController
);

/**
 * @route   GET /api/items/my
 * @desc    Get authenticated user's items
 * @access  Private (Authenticated users)
 */
router.get(
  '/my',
  rateLimiter,
  authenticate,
  itemController.getMyItemsController
);

/**
 * @route   GET /api/items/category/:categoryIdOrSlug
 * @desc    Get items by category (ID or slug)
 * @access  Public
 */
router.get(
  '/category/:categoryIdOrSlug',
  rateLimiter,
  itemController.getItemsByCategoryController
);

/**
 * @route   GET /api/items/:id
 * @desc    Get single item by ID
 * @access  Public
 */
router.get(
  '/:id',
  rateLimiter,
  validate(getItemSchema),
  itemController.getItemByIdController
);

/**
 * @route   GET /api/items/:id/similar
 * @desc    Get similar items based on category and location
 * @access  Public
 */
router.get(
  '/:id/similar',
  rateLimiter,
  itemController.getSimilarItemsController
);

/**
 * @route   PATCH /api/items/:id
 * @desc    Update item
 * @access  Private (Item owner only, not suspended)
 */
router.patch(
  '/:id',
  rateLimiter,
  authenticate,
  checkSuspension,
  validate(updateItemSchema),
  itemController.updateItemController
);

/**
 * @route   DELETE /api/items/:id
 * @desc    Delete item
 * @access  Private (Item owner or admin)
 */
router.delete(
  '/:id',
  rateLimiter,
  authenticate,
  validate(deleteItemSchema),
  itemController.deleteItemController
);

/**
 * @route   POST /api/items/:id/close
 * @desc    Close item (mark as closed)
 * @access  Private (Item owner only)
 */
router.post(
  '/:id/close',
  rateLimiter,
  authenticate,
  validate(closeItemSchema),
  itemController.closeItemController
);

/**
 * @route   PATCH /api/items/:id/feature
 * @desc    Feature or unfeature an item
 * @access  Private (Admin only)
 */
router.patch(
  '/:id/feature',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(featureItemSchema),
  itemController.featureItemController
);

/**
 * @route   GET /api/items/user/:userId
 * @desc    Get items by user ID
 * @access  Public
 */
router.get(
  '/user/:userId',
  rateLimiter,
  itemController.getUserItemsController
);

export default router;
