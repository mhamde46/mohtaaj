import { Response, NextFunction } from 'express';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { sendSuccess } from '../../common/utils/response.util';
import * as userService from './users.service';

export const getMeController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.userId) {
      throw new Error('User not authenticated');
    }
    
    const userId = req.user.userId;
    const user = await userService.getMyProfile(userId);
    sendSuccess(res, user);
  } catch (error) {
    next(error);
  }
};

export const updateMeController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.userId) {
      throw new Error('User not authenticated');
    }
    
    const userId = req.user.userId;
    const user = await userService.updateMyProfile(userId, req.body);
    sendSuccess(res, user);
  } catch (error) {
    next(error);
  }
};

export const changePasswordController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.userId) {
      throw new Error('User not authenticated');
    }
    
    const userId = req.user.userId;
    const result = await userService.changePassword(userId, req.body);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const getTopUsersController = (async (req: IAuthenticatedRequest, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const topUsers = await userService.getTopUsers(limit);
  return sendSuccess(res, topUsers);
});

export const getUserController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      throw new Error('User ID is required');
    }
    
    const requesterId = req.user?.userId;
    const user = await userService.getUserById(id, requesterId);
    sendSuccess(res, user);
  } catch (error) {
    next(error);
  }
};

export const getUserItemsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      throw new Error('User ID is required');
    }
    
    // Parse query parameters with proper defaults
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as string | undefined;
    
    const result = await userService.getUserItems(id, page, limit, status);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const getUserRatingsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    
    if (!id) {
      throw new Error('User ID is required');
    }
    
    // Parse query parameters with proper defaults
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    
    const result = await userService.getUserRatings(id, page, limit);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const rateUserController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.userId) {
      throw new Error('User not authenticated');
    }
    
    const fromUserId = req.user.userId;
    const { id: toUserId } = req.params;
    
    if (!toUserId) {
      throw new Error('User ID is required');
    }
    
    const rating = await userService.rateUser(fromUserId, toUserId, req.body);
    sendSuccess(res, rating, 201);
  } catch (error) {
    next(error);
  }
};