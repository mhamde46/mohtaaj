import { Response } from 'express';
import { IAuthenticatedRequest } from '../../../../common/types/auth.types';
import * as contentService from './content.service';
import { successResponse } from '../../../../common/utils/response.util';
import { asyncHandler } from '../../../../common/utils/async-handler.util';
import { createAuditLog } from '../audit.service';

/**
 * @route   GET /api/admin/crm/content/flagged
 * @desc    Get flagged/reported items
 * @access  Private (Admin only)
 */
export const getFlaggedItemsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const options: any = {};

  if (req.query.page) options.page = parseInt(req.query.page as string);
  if (req.query.limit) options.limit = parseInt(req.query.limit as string);
  if (req.query.status) options.status = req.query.status;

  const result = await contentService.getFlaggedItems(options);
  return successResponse(res, result, 'Flagged items retrieved successfully');
});

/**
 * @route   POST /api/admin/crm/content/:itemId/approve
 * @desc    Approve a flagged item
 * @access  Private (Admin only)
 */
export const approveItemController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { itemId } = req.params;
  const { notes } = req.body;
  const adminId = req.user!.userId;

  const item = await contentService.approveItem(itemId!, notes);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'ITEM_APPROVED',
    targetType: 'item',
    targetId: itemId!,
    details: { notes },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, item, 'Item approved successfully');
});

/**
 * @route   POST /api/admin/crm/content/:itemId/remove
 * @desc    Remove an item
 * @access  Private (Admin only)
 */
export const removeItemController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { itemId } = req.params;
  const { reason, notifyOwner } = req.body;
  const adminId = req.user!.userId;

  const item = await contentService.removeItem(itemId!, reason, notifyOwner);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'ITEM_REMOVED',
    targetType: 'item',
    targetId: itemId!,
    details: { reason, notifyOwner },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, item, 'Item removed successfully');
});

/**
 * @route   PATCH /api/admin/crm/content/:itemId/feature
 * @desc    Feature/Unfeature an item
 * @access  Private (Admin only)
 */
export const toggleFeatureItemController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { itemId } = req.params;
  const { featured } = req.body;
  const adminId = req.user!.userId;

  const item = await contentService.toggleFeatureItem(itemId!, featured);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: featured ? 'ITEM_FEATURED' : 'ITEM_UNFEATURED',
    targetType: 'item',
    targetId: itemId!,
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, item, `Item ${featured ? 'featured' : 'unfeatured'} successfully`);
});

/**
 * @route   GET /api/admin/crm/content/items
 * @desc    Get all items with admin filters
 * @access  Private (Admin only)
 */
export const getAllItemsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const options: any = {};

  if (req.query.page) options.page = parseInt(req.query.page as string);
  if (req.query.limit) options.limit = parseInt(req.query.limit as string);
  if (req.query.status) options.status = req.query.status;
  if (req.query.categoryId) options.categoryId = req.query.categoryId as string;
  if (req.query.search) options.search = req.query.search as string;
  if (req.query.sortBy) options.sortBy = req.query.sortBy as string;
  if (req.query.sortOrder) options.sortOrder = req.query.sortOrder as 'asc' | 'desc';

  const result = await contentService.getAllItems(options);
  return successResponse(res, result, 'Items retrieved successfully');
});
