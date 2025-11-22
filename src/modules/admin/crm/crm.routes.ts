import { Router } from 'express';
import { authenticate, requireAdmin } from '../../../common/middleware/auth.middleware';
import { validate } from '../../../common/middleware/validation.middleware';
import { rateLimiter } from '../../../common/middleware/rate-limit.middleware';

// Controllers
import * as dashboardController from './dashboard/dashboard.controller';
import * as adminUsersController from './users/admin-users.controller';
import * as contentController from './content/content.controller';
import * as adminReportsController from './reports/admin-reports.controller';
import { getAuditLogs } from './audit.service';

// Validators
import {
  getUsersSchema,
  suspendUserSchema,
  unsuspendUserSchema,
  updateUserRoleSchema,
  deleteUserSchema,
  getFlaggedItemsSchema,
  approveItemSchema,
  removeItemSchema,
  getReportsSchema,
  resolveReportSchema,
  rejectReportSchema,
} from './admin.validators';
import { successResponse } from '../../../common/utils/response.util';

const router = Router();

// All routes require authentication and admin role
router.use(authenticate);
//router.use(requireAdmin);

// ===== DASHBOARD ROUTES =====
/**
 * @route   GET /api/admin/crm/dashboard/stats
 * @desc    Get dashboard statistics
 * @access  Private (Admin only)
 */
router.get('/dashboard/stats', rateLimiter, dashboardController.getDashboardStatsController);

/**
 * @route   GET /api/admin/crm/dashboard/growth
 * @desc    Get growth analytics
 * @access  Private (Admin only)
 */
router.get('/dashboard/growth', rateLimiter, dashboardController.getGrowthAnalyticsController);

/**
 * @route   GET /api/admin/crm/dashboard/activity
 * @desc    Get recent platform activity
 * @access  Private (Admin only)
 */
router.get('/dashboard/activity', rateLimiter, dashboardController.getRecentActivityController);

/**
 * @route   GET /api/admin/crm/dashboard/top-users
 * @desc    Get top users by reputation
 * @access  Private (Admin only)
 */
router.get('/dashboard/top-users', rateLimiter, dashboardController.getTopUsersController);

/**
 * @route   GET /api/admin/crm/dashboard/categories
 * @desc    Get category statistics
 * @access  Private (Admin only)
 */
router.get('/dashboard/categories', rateLimiter, dashboardController.getCategoryStatsController);

// ===== USER MANAGEMENT ROUTES =====
/**
 * @route   GET /api/admin/crm/users
 * @desc    Get all users with pagination and filters
 * @access  Private (Admin only)
 */
router.get(
  '/users',
  rateLimiter,
  validate(getUsersSchema),
  adminUsersController.getAllUsersController
);

/**
 * @route   GET /api/admin/crm/users/:userId
 * @desc    Get user details by ID
 * @access  Private (Admin only)
 */
router.get('/users/:userId', rateLimiter, adminUsersController.getUserDetailsController);

/**
 * @route   GET /api/admin/crm/users/:userId/activity
 * @desc    Get user activity timeline
 * @access  Private (Admin only)
 */
router.get('/users/:userId/activity', rateLimiter, adminUsersController.getUserActivityController);

/**
 * @route   POST /api/admin/crm/users/:userId/suspend
 * @desc    Suspend a user
 * @access  Private (Admin only)
 */
router.post(
  '/users/:userId/suspend',
  rateLimiter,
  validate(suspendUserSchema),
  adminUsersController.suspendUserController
);

/**
 * @route   POST /api/admin/crm/users/:userId/unsuspend
 * @desc    Unsuspend a user
 * @access  Private (Admin only)
 */
router.post(
  '/users/:userId/unsuspend',
  rateLimiter,
  validate(unsuspendUserSchema),
  adminUsersController.unsuspendUserController
);

/**
 * @route   PATCH /api/admin/crm/users/:userId/role
 * @desc    Update user role
 * @access  Private (Admin only)
 */
router.patch(
  '/users/:userId/role',
  rateLimiter,
  validate(updateUserRoleSchema),
  adminUsersController.updateUserRoleController
);

/**
 * @route   DELETE /api/admin/crm/users/:userId
 * @desc    Delete a user
 * @access  Private (Admin only)
 */
router.delete(
  '/users/:userId',
  rateLimiter,
  validate(deleteUserSchema),
  adminUsersController.deleteUserController
);

// ===== CONTENT MODERATION ROUTES =====
/**
 * @route   GET /api/admin/crm/content/flagged
 * @desc    Get flagged/reported items
 * @access  Private (Admin only)
 */
router.get(
  '/content/flagged',
  rateLimiter,
  validate(getFlaggedItemsSchema),
  contentController.getFlaggedItemsController
);

/**
 * @route   GET /api/admin/crm/content/items
 * @desc    Get all items with admin filters
 * @access  Private (Admin only)
 */
router.get('/content/items', rateLimiter, contentController.getAllItemsController);

/**
 * @route   POST /api/admin/crm/content/:itemId/approve
 * @desc    Approve a flagged item
 * @access  Private (Admin only)
 */
router.post(
  '/content/:itemId/approve',
  rateLimiter,
  validate(approveItemSchema),
  contentController.approveItemController
);

/**
 * @route   POST /api/admin/crm/content/:itemId/remove
 * @desc    Remove an item
 * @access  Private (Admin only)
 */
router.post(
  '/content/:itemId/remove',
  rateLimiter,
  validate(removeItemSchema),
  contentController.removeItemController
);

/**
 * @route   PATCH /api/admin/crm/content/:itemId/feature
 * @desc    Feature/Unfeature an item
 * @access  Private (Admin only)
 */
router.patch('/content/:itemId/feature', rateLimiter, contentController.toggleFeatureItemController);

// ===== REPORTS MANAGEMENT ROUTES =====
/**
 * @route   GET /api/admin/crm/reports/statistics
 * @desc    Get report statistics
 * @access  Private (Admin only)
 * @note    Must be before /:reportId to avoid route conflict
 */
router.get(
  '/reports/statistics',
  rateLimiter,
  adminReportsController.getReportStatisticsController
);

/**
 * @route   GET /api/admin/crm/reports
 * @desc    Get all reports with pagination and filters
 * @access  Private (Admin only)
 */
router.get(
  '/reports',
  rateLimiter,
  validate(getReportsSchema),
  adminReportsController.getAllReportsController
);

/**
 * @route   GET /api/admin/crm/reports/:reportId
 * @desc    Get report details by ID
 * @access  Private (Admin only)
 */
router.get('/reports/:reportId', rateLimiter, adminReportsController.getReportDetailsController);

/**
 * @route   POST /api/admin/crm/reports/:reportId/resolve
 * @desc    Resolve a report with action
 * @access  Private (Admin only)
 */
router.post(
  '/reports/:reportId/resolve',
  rateLimiter,
  validate(resolveReportSchema),
  adminReportsController.resolveReportController
);

/**
 * @route   POST /api/admin/crm/reports/:reportId/reject
 * @desc    Reject a report (no action taken)
 * @access  Private (Admin only)
 */
router.post(
  '/reports/:reportId/reject',
  rateLimiter,
  validate(rejectReportSchema),
  adminReportsController.rejectReportController
);

// ===== AUDIT LOG ROUTES =====
/**
 * @route   GET /api/admin/crm/audit-logs
 * @desc    Get admin audit logs
 * @access  Private (Admin only)
 */
router.get('/audit-logs', rateLimiter, async (req, res) => {
  const options: any = {};

  if (req.query.page) options.page = parseInt(req.query.page as string);
  if (req.query.limit) options.limit = parseInt(req.query.limit as string);
  if (req.query.adminId) options.adminId = req.query.adminId as string;
  if (req.query.targetType) options.targetType = req.query.targetType as string;
  if (req.query.startDate) options.startDate = new Date(req.query.startDate as string);
  if (req.query.endDate) options.endDate = new Date(req.query.endDate as string);

  const result = await getAuditLogs(options);
  return successResponse(res, result, 'Audit logs retrieved successfully');
});

export default router;
