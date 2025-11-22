import { Router } from 'express';
import * as favoriteController from './favorites.controller';
import { authenticate } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { favoriteItemParamSchema, getUserFavoritesSchema } from './favorites.validators';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';

const router = Router();

/**
 * @route   POST /api/favorites/:itemId
 * @desc    Add item to favorites
 * @access  Private (Authenticated users)
 */
router.post(
  '/:itemId',
  rateLimiter,
  authenticate,
  validate(favoriteItemParamSchema),
  favoriteController.addFavoriteController
);

/**
 * @route   DELETE /api/favorites/:itemId
 * @desc    Remove item from favorites
 * @access  Private (Authenticated users)
 */
router.delete(
  '/:itemId',
  rateLimiter,
  authenticate,
  validate(favoriteItemParamSchema),
  favoriteController.removeFavoriteController
);

/**
 * @route   GET /api/favorites
 * @desc    Get user's favorite items
 * @access  Private (Authenticated users)
 */
router.get(
  '/',
  rateLimiter,
  authenticate,
  validate(getUserFavoritesSchema),
  favoriteController.getFavoritesController
);

/**
 * @route   GET /api/favorites/:itemId/check
 * @desc    Check if item is favorited by user
 * @access  Private (Authenticated users)
 */
router.get(
  '/:itemId/check',
  rateLimiter,
  authenticate,
  validate(favoriteItemParamSchema),
  favoriteController.checkFavoriteController
);

/**
 * @route   GET /api/favorites/:itemId/count
 * @desc    Get favorite count for item
 * @access  Public
 */
router.get(
  '/:itemId/count',
  rateLimiter,
  validate(favoriteItemParamSchema),
  favoriteController.getFavoriteCountController
);

export default router;
