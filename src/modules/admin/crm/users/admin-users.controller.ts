import { Response } from 'express';
import { IAuthenticatedRequest } from '../../../../common/types/auth.types';
import * as adminUsersService from './admin-users.service';
import { successResponse } from '../../../../common/utils/response.util';
import { asyncHandler } from '../../../../common/utils/async-handler.util';
import { createAuditLog } from '../audit.service';

/**
 * @route   GET /api/admin/crm/users
 * @desc    Get all users with pagination and filters
 * @access  Private (Admin only)
 */
export const getAllUsersController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const options: any = {};

  if (req.query.page) options.page = parseInt(req.query.page as string);
  if (req.query.limit) options.limit = parseInt(req.query.limit as string);
  if (req.query.role) options.role = req.query.role;
  if (req.query.isVerified) options.isVerified = req.query.isVerified === 'true';
  if (req.query.search) options.search = req.query.search as string;
  if (req.query.city) options.city = req.query.city as string;
  if (req.query.sortBy) options.sortBy = req.query.sortBy as string;
  if (req.query.sortOrder) options.sortOrder = req.query.sortOrder as 'asc' | 'desc';

  const result = await adminUsersService.getAllUsers(options);
  return successResponse(res, result, 'Users retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/users/:userId
 * @desc    Get user details by ID
 * @access  Private (Admin only)
 */
export const getUserDetailsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const user = await adminUsersService.getUserDetailsById(userId!);
  return successResponse(res, user, 'User details retrieved successfully');
});

/**
 * @route   POST /api/admin/crm/users/:userId/suspend
 * @desc    Suspend a user
 * @access  Private (Admin only)
 */
export const suspendUserController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { reason, duration } = req.body;
  const adminId = req.user!.userId;

  const suspension = await adminUsersService.suspendUser(userId!, adminId, reason, duration);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'USER_SUSPENDED',
    targetType: 'user',
    targetId: userId!,
    details: { reason, duration, suspensionId: suspension.id },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, suspension, 'User suspended successfully');
});

/**
 * @route   POST /api/admin/crm/users/:userId/unsuspend
 * @desc    Unsuspend a user
 * @access  Private (Admin only)
 */
export const unsuspendUserController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const adminId = req.user!.userId;

  const result = await adminUsersService.unsuspendUser(userId!);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'USER_UNSUSPENDED',
    targetType: 'user',
    targetId: userId!,
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, result, 'User unsuspended successfully');
});

/**
 * @route   PATCH /api/admin/crm/users/:userId/role
 * @desc    Update user role
 * @access  Private (Admin only)
 */
export const updateUserRoleController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { role } = req.body;
  const adminId = req.user!.userId;

  const user = await adminUsersService.updateUserRole(userId!, role);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'USER_ROLE_UPDATED',
    targetType: 'user',
    targetId: userId!,
    details: { newRole: role },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, user, 'User role updated successfully');
});

/**
 * @route   DELETE /api/admin/crm/users/:userId
 * @desc    Delete a user
 * @access  Private (Admin only)
 */
export const deleteUserController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const adminId = req.user!.userId;

  const result = await adminUsersService.deleteUser(userId!);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'USER_DELETED',
    targetType: 'user',
    targetId: userId!,
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, result, 'User deleted successfully');
});

/**
 * @route   GET /api/admin/crm/users/:userId/activity
 * @desc    Get user activity timeline
 * @access  Private (Admin only)
 */
export const getUserActivityController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

  const timeline = await adminUsersService.getUserActivityTimeline(userId!, limit);
  return successResponse(res, timeline, 'User activity retrieved successfully');
});
