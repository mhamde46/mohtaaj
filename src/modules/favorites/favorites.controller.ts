import { Response } from 'express';
import * as favoriteService from './favorites.service';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { GetUserFavoritesQuery } from './favorites.validators';

// Add Favorite
export const addFavoriteController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { itemId } = req.params;
    const userId = req.user?.userId;

    if (!itemId) {
      throw new Error('Item ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const favorite = await favoriteService.addFavorite(userId, itemId);

    sendSuccess(
      res,
      {
        favorite,
        message: 'Item added to favorites successfully',
      },
      201
    );
  }
);

// Remove Favorite
export const removeFavoriteController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { itemId } = req.params;
    const userId = req.user?.userId;

    if (!itemId) {
      throw new Error('Item ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    await favoriteService.removeFavorite(userId, itemId);

    sendSuccess(
      res,
      {
        message: 'Item removed from favorites successfully',
      },
      200
    );
  }
);

// Get User Favorites
export const getFavoritesController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    // Parse query parameters
    const query: GetUserFavoritesQuery = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
    };

    const result = await favoriteService.getUserFavorites(
      userId,
      query.page,
      query.limit
    );

    sendSuccess(res, result, 200);
  }
);

// Check if Item is Favorited
export const checkFavoriteController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { itemId } = req.params;
    const userId = req.user?.userId;

    if (!itemId) {
      throw new Error('Item ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const isFavorited = await favoriteService.isItemFavorited(userId, itemId);

    sendSuccess(
      res,
      {
        itemId,
        isFavorited,
      },
      200
    );
  }
);

// Get Favorite Count for Item
export const getFavoriteCountController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { itemId } = req.params;

    if (!itemId) {
      throw new Error('Item ID is required');
    }

    const count = await favoriteService.getFavoriteCount(itemId);

    sendSuccess(
      res,
      {
        itemId,
        count,
      },
      200
    );
  }
);
