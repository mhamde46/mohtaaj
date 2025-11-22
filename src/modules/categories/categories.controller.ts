import { Response } from 'express';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import * as categoryService from './categories.service';
import {
  CreateCategoryInput,
  UpdateCategoryInput,
  GetCategoriesQuery,
} from './categories.validators';

// Create Category (Admin only)
export const createCategoryController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const data: CreateCategoryInput = req.body;

    const category = await categoryService.createCategory(data);

    sendSuccess(res, category, 201);
  }
);

// Get Categories with Filters and Pagination
export const getCategoriesController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const query: GetCategoriesQuery = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 50,
      parentId: req.query.parentId as string,
      isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
      search: req.query.search as string,
    };

    const result = await categoryService.getCategories(query);

    sendSuccess(res, result, 200);
  }
);

// Get Categories Tree
export const getCategoriesTreeController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const categories = await categoryService.getCategoriesTree();

    sendSuccess(res, categories, 200);
  }
);

// Get Single Category by ID
export const getCategoryByIdController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;

    if (!id) {
      throw new Error('Category ID is required');
    }

    const category = await categoryService.getCategoryById(id);

    sendSuccess(res, category, 200);
  }
);

// Get Category by Slug
export const getCategoryBySlugController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { slug } = req.params;

    if (!slug) {
      throw new Error('Slug is required');
    }

    const category = await categoryService.getCategoryBySlug(slug);

    sendSuccess(res, category, 200);
  }
);

// Update Category (Admin only)
export const updateCategoryController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const data: UpdateCategoryInput = req.body;

    if (!id) {
      throw new Error('Category ID is required');
    }

    const category = await categoryService.updateCategory(id, data);

    sendSuccess(res, category, 200);
  }
);

// Delete Category (Admin only)
export const deleteCategoryController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;

    if (!id) {
      throw new Error('Category ID is required');
    }

    await categoryService.deleteCategory(id);

    sendSuccess(res, { message: 'Category deleted successfully' }, 200);
  }
);

// Get Popular Categories
export const getPopularCategoriesController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const categories = await categoryService.getPopularCategories(limit);

    sendSuccess(res, categories, 200);
  }
);
