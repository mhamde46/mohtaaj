import { Router } from 'express';
import * as pointsController from './points.controller';
import { authenticate, authorize } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  getHistorySchema,
  redeemPointsSchema,
  addPointsSchema,
  deductPointsSchema,
} from './points.validators';

const router = Router();

// ============= PUBLIC ROUTES =============

/**
 * @route   GET /api/points/leaderboard
 * @desc    Get points leaderboard (top users)
 * @access  Public
 */
router.get(
  '/leaderboard',
  rateLimiter,
  pointsController.getLeaderboardController
);

/**
 * @route   GET /api/points/costs
 * @desc    Get redemption costs and earning rates
 * @access  Public
 */
router.get(
  '/costs',
  rateLimiter,
  pointsController.getRedemptionCostsController
);

// ============= AUTHENTICATED USER ROUTES =============

/**
 * @route   GET /api/points/balance
 * @desc    Get authenticated user's points balance
 * @access  Private (Authenticated users)
 */
router.get(
  '/balance',
  rateLimiter,
  authenticate,
  pointsController.getBalanceController
);

/**
 * @route   GET /api/points/history
 * @desc    Get authenticated user's points transaction history
 * @access  Private (Authenticated users)
 */
router.get(
  '/history',
  rateLimiter,
  authenticate,
  validate(getHistorySchema),
  pointsController.getHistoryController
);

/**
 * @route   POST /api/points/redeem
 * @desc    Redeem points for benefits
 * @access  Private (Authenticated users)
 */
router.post(
  '/redeem',
  rateLimiter,
  authenticate,
  validate(redeemPointsSchema),
  pointsController.redeemPointsController
);

// ============= ADMIN ROUTES =============

/**
 * @route   POST /api/points/admin/add
 * @desc    Admin: Add points to a user
 * @access  Private (Admin only)
 */
router.post(
  '/admin/add',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(addPointsSchema),
  pointsController.addPointsController
);

/**
 * @route   POST /api/points/admin/deduct
 * @desc    Admin: Deduct points from a user
 * @access  Private (Admin only)
 */
router.post(
  '/admin/deduct',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(deductPointsSchema),
  pointsController.deductPointsController
);

/**
 * @route   GET /api/points/admin/user/:userId/balance
 * @desc    Admin: Get any user's points balance
 * @access  Private (Admin only)
 */
router.get(
  '/admin/user/:userId/balance',
  rateLimiter,
  authenticate,
  authorize('admin'),
  pointsController.getUserBalanceController
);

/**
 * @route   GET /api/points/admin/user/:userId/history
 * @desc    Admin: Get any user's points history
 * @access  Private (Admin only)
 */
router.get(
  '/admin/user/:userId/history',
  rateLimiter,
  authenticate,
  authorize('admin'),
  validate(getHistorySchema),
  pointsController.getUserHistoryController
);

export default router;
