import { Request, Response, NextFunction } from 'express';
import * as badgesService from './badges.service';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { CreateBadgeInput, UpdateBadgeInput } from './badges.validators';

/**
 * Get all available badges
 */
export const getAllBadgesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const badges = await badgesService.getAllBadges();

    res.status(200).json({
      success: true,
      data: badges,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get badges earned by authenticated user
 */
export const getUserBadgesController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const userBadges = await badgesService.getUserBadges(userId);

    res.status(200).json({
      success: true,
      data: userBadges,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get badges for a specific user by ID
 */
export const getUserBadgesByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.params.userId as string;

    const userBadges = await badgesService.getUserBadgesById(userId);

    res.status(200).json({
      success: true,
      data: userBadges,
    });
  } catch (error) {
    next(error);
  }
};

// ============= ADMIN CONTROLLERS =============

/**
 * Admin: Get badge by ID
 */
export const getBadgeByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { badgeId } = req.params;

    if (!badgeId) {
      throw new Error('Badge ID is required');
    }

    const badge = await badgesService.getBadgeById(badgeId);

    res.status(200).json({
      success: true,
      data: badge,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create new badge
 */
export const createBadgeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as CreateBadgeInput;

    const badge = await badgesService.createBadge(data);

    res.status(201).json({
      success: true,
      data: badge,
      message: 'Badge created successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Update existing badge
 */
export const updateBadgeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { badgeId } = req.params;

    if (!badgeId) {
      throw new Error('Badge ID is required');
    }

    const data = req.body as UpdateBadgeInput;

    const badge = await badgesService.updateBadge(badgeId, data);

    res.status(200).json({
      success: true,
      data: badge,
      message: 'Badge updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Delete badge
 */
export const deleteBadgeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { badgeId } = req.params;

    if (!badgeId) {
      throw new Error('Badge ID is required');
    }

    await badgesService.deleteBadge(badgeId);

    res.status(200).json({
      success: true,
      message: 'Badge deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Get all users with their badges
 */
export const getAllUsersWithBadgesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const usersWithBadges = await badgesService.getAllUsersWithBadges();

    res.status(200).json({
      success: true,
      data: usersWithBadges,
    });
  } catch (error) {
    next(error);
  }
};
