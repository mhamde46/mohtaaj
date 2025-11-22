import { Response } from 'express';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import * as itemService from './items.service';
import {
  CreateItemInput,
  UpdateItemInput,
  GetItemsQuery,
  FeatureItemInput,
} from './items.validators';

// Create Item
export const createItemController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user!.userId;
    const data: CreateItemInput = req.body;

    const item = await itemService.createItem(userId, data);

    sendSuccess(res, item, 201);
  }
);

// Get Items with Filters and Pagination
export const getItemsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    // Parse query parameters manually since they come as strings
    const query: GetItemsQuery = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      categoryId: req.query.categoryId as string,
      condition: req.query.condition as any,
      status: req.query.status as any,
      city: req.query.city as string,
      isFree: req.query.isFree === 'true' ? true : req.query.isFree === 'false' ? false : undefined,
      isFeatured: req.query.isFeatured === 'true' ? true : req.query.isFeatured === 'false' ? false : undefined,
      search: req.query.search as string,
      sortBy: (req.query.sortBy as any) || 'createdAt',
      sortOrder: (req.query.sortOrder as any) || 'desc',
      minLat: req.query.minLat ? parseFloat(req.query.minLat as string) : undefined,
      maxLat: req.query.maxLat ? parseFloat(req.query.maxLat as string) : undefined,
      minLng: req.query.minLng ? parseFloat(req.query.minLng as string) : undefined,
      maxLng: req.query.maxLng ? parseFloat(req.query.maxLng as string) : undefined,
      maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined,
      minPrice: req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined,
    };

    const result = await itemService.getItems(query);

    sendSuccess(res, result, 200);
  }
);

// Get Single Item by ID
export const getItemByIdController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;

    if (!id) {
      throw new Error('Item ID is required');
    }

    const item = await itemService.getItemById(id);

    sendSuccess(res, item, 200);
  }
);

// Update Item
export const updateItemController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.userId;
    const data: UpdateItemInput = req.body;

    if (!id) {
      throw new Error('Item ID is required');
    }

    const item = await itemService.updateItem(id, userId, data);

    sendSuccess(res, item, 200);
  }
);

// Delete Item
export const deleteItemController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    if (!id) {
      throw new Error('Item ID is required');
    }

    await itemService.deleteItem(id, userId, userRole);

    sendSuccess(res, { message: 'Item deleted successfully' }, 200);
  }
);

// Close Item
export const closeItemController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.userId;

    if (!id) {
      throw new Error('Item ID is required');
    }

    const item = await itemService.closeItem(id, userId);

    sendSuccess(res, item, 200);
  }
);

// Feature/Unfeature Item (Admin only)
export const featureItemController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const data: FeatureItemInput = req.body;

    if (!id) {
      throw new Error('Item ID is required');
    }

    const item = await itemService.featureItem(id, data);

    sendSuccess(res, item, 200);
  }
);

// Get Featured Items
export const getFeaturedItemsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const items = await itemService.getFeaturedItems(limit);

    sendSuccess(res, items, 200);
  }
);

// Get User's Items
export const getUserItemsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { userId } = req.params;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as any;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const result = await itemService.getUserItems(userId, page, limit, status);

    sendSuccess(res, result, 200);
  }
);

// Get My Items (authenticated user's items)
export const getMyItemsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user!.userId;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as any;

    const result = await itemService.getUserItems(userId, page, limit, status);

    sendSuccess(res, result, 200);
  }
);

// Get Items by Category
export const getItemsByCategoryController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { categoryIdOrSlug } = req.params;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    if (!categoryIdOrSlug) {
      throw new Error('Category ID or slug is required');
    }

    const result = await itemService.getItemsByCategory(categoryIdOrSlug, page, limit);

    sendSuccess(res, result, 200);
  }
);

// Get Similar Items
export const getSimilarItemsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 5;

    if (!id) {
      throw new Error('Item ID is required');
    }

    const items = await itemService.getSimilarItems(id, limit);

    sendSuccess(res, items, 200);
  }
);
