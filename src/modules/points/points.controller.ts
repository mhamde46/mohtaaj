import { Request, Response, NextFunction } from 'express';
import * as pointsService from './points.service';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import {
  GetHistoryQuery,
  RedeemPointsInput,
  AddPointsInput,
  DeductPointsInput,
} from './points.validators';

/**
 * Get user's points balance
 */
export const getBalanceController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const balance = await pointsService.getBalance(userId);

    res.status(200).json({
      success: true,
      data: {
        balance,
        userId,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's points transaction history
 */
export const getHistoryController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    //const query = req.query as unknown as GetHistoryQuery;
    const query: GetHistoryQuery = {
     page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
     limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
     type: req.query.type as any,
    }
    const result = await pointsService.getHistory(userId, query);

    res.status(200).json({
      success: true,
      data: result.points,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Redeem points for benefits
 */
export const redeemPointsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    const data = req.body as RedeemPointsInput;

    const result = await pointsService.redeemPoints(userId, data);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get points leaderboard (public)
 */
export const getLeaderboardController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;

    const leaderboard = await pointsService.getLeaderboard(limit);

    res.status(200).json({
      success: true,
      data: leaderboard,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get redemption costs (public)
 */
export const getRedemptionCostsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // DEPRECATED: These constants have been moved to database-driven rules
    // Admins should use the Point Rules and Badge Rules APIs instead
    res.status(200).json({
      success: true,
      data: {
        message: 'Point costs and earning rates are now configured via admin APIs',
        note: 'Use /api/admin/gamification/point-rules to manage point earning rules',
        note2: 'Use /api/admin/gamification/badge-rules to manage badge redemption costs',
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============= ADMIN CONTROLLERS =============

/**
 * Admin: Add points to a user
 */
export const addPointsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as AddPointsInput;
    const { userId, type, amount, reason } = data;

    const pointRecord = await pointsService.addPoints(
      userId,
      type,
      amount,
      reason
    );

    const newBalance = await pointsService.getBalance(userId);

    res.status(201).json({
      success: true,
      data: {
        pointRecord,
        newBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Deduct points from a user
 */
export const deductPointsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as DeductPointsInput;
    const { userId, amount, reason } = data;

    const pointRecord = await pointsService.deductPoints(userId, amount, reason);

    const newBalance = await pointsService.getBalance(userId);

    res.status(200).json({
      success: true,
      data: {
        pointRecord,
        newBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Get any user's balance
 */
export const getUserBalanceController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const balance = await pointsService.getBalance(userId);

    res.status(200).json({
      success: true,
      data: {
        balance,
        userId,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Get any user's points history
 */
export const getUserHistoryController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = req.params;
    //const query = req.query as unknown as GetHistoryQuery;
    const query: GetHistoryQuery = {
     page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
     limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
     type: req.query.type as any,
    }
    if (!userId) {
      throw new Error('User ID is required');
    }

    const result = await pointsService.getHistory(userId, query);

    res.status(200).json({
      success: true,
      data: result.points,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};
