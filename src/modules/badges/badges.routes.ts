import { Router } from 'express';
import * as badgesController from './badges.controller';
import { authenticate, authorize } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  getAllBadgesSchema,
  getUserBadgesSchema,
  createBadgeSchema,
  updateBadgeSchema,
  deleteBadgeSchema,
} from './badges.validators';

const router = Router();

// ============= PUBLIC ROUTES =============

/**
 * @route   GET /api/badges
 * @desc    Get all available badges
 * @access  Public
 */
router.get(
  '/',
  rateLimiter,
  validate(getAllBadgesSchema),
  badgesController.getAllBadgesController
);

// ============= AUTHENTICATED USER ROUTES =============

/**
 * @route   GET /api/badges/my-badges
 * @desc    Get badges earned by authenticated user
 * @access  Private (Authenticated users)
 */
router.get(
  '/my-badges',
  rateLimiter,
  authenticate,
  validate(getUserBadgesSchema),
  badgesController.getUserBadgesController
);

/**
 * @route   GET /api/badges/user/:userId
 * @desc    Get badges for a specific user by ID
 * @access  Public
 */
router.get(
  '/user/:userId',
  rateLimiter,
  badgesController.getUserBadgesByIdController
);

// ============= ADMIN ROUTES =============

/**
 * @route   POST /api/badges/admin
 * @desc    Admin: Create new badge
 * @access  Private (Admin only)
 */
router.post(
  '/admin',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(createBadgeSchema),
  badgesController.createBadgeController
);

/**
 * @route   GET /api/badges/admin/users-with-badges
 * @desc    Admin: Get all users with their badges
 * @access  Private (Admin only)
 * @note    Must be before /admin/:badgeId to avoid conflict
 */
router.get(
  '/admin/users-with-badges',
  rateLimiter,
  authenticate,
  authorize('admin'),
  badgesController.getAllUsersWithBadgesController
);

/**
 * @route   GET /api/badges/admin/:badgeId
 * @desc    Admin: Get badge by ID
 * @access  Private (Admin only)
 */
router.get(
  '/admin/:badgeId',
  rateLimiter,
  authenticate,
  authorize('admin'),
  badgesController.getBadgeByIdController
);

/**
 * @route   PUT /api/badges/admin/:badgeId
 * @desc    Admin: Update badge
 * @access  Private (Admin only)
 */
router.put(
  '/admin/:badgeId',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(updateBadgeSchema),
  badgesController.updateBadgeController
);

/**
 * @route   DELETE /api/badges/admin/:badgeId
 * @desc    Admin: Delete badge
 * @access  Private (Admin only)
 */
router.delete(
  '/admin/:badgeId',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(deleteBadgeSchema),
  badgesController.deleteBadgeController
);

export default router;
