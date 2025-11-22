import { Response } from 'express';
import { IAuthenticatedRequest } from '../../../../common/types/auth.types';
import * as dashboardService from './dashboard.service';
import { successResponse } from '../../../../common/utils/response.util';
import { asyncHandler } from '../../../../common/utils/async-handler.util';

/**
 * @route   GET /api/admin/crm/dashboard/stats
 * @desc    Get dashboard statistics
 * @access  Private (Admin only)
 */
export const getDashboardStatsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const stats = await dashboardService.getDashboardStats();
  return successResponse(res, stats, 'Dashboard statistics retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/dashboard/growth
 * @desc    Get growth analytics
 * @access  Private (Admin only)
 */
export const getGrowthAnalyticsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const days = req.query.days ? parseInt(req.query.days as string) : 30;
  const growth = await dashboardService.getGrowthAnalytics(days);
  return successResponse(res, growth, 'Growth analytics retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/dashboard/activity
 * @desc    Get recent platform activity
 * @access  Private (Admin only)
 */
export const getRecentActivityController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
  const activity = await dashboardService.getRecentActivity(limit);
  return successResponse(res, activity, 'Recent activity retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/dashboard/top-users
 * @desc    Get top users by reputation
 * @access  Private (Admin only)
 */
export const getTopUsersController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const topUsers = await dashboardService.getTopUsers(limit);
  return successResponse(res, topUsers, 'Top users retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/dashboard/categories
 * @desc    Get category statistics
 * @access  Private (Admin only)
 */
export const getCategoryStatsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const categoryStats = await dashboardService.getCategoryStats();
  return successResponse(res, categoryStats, 'Category statistics retrieved successfully');
});
