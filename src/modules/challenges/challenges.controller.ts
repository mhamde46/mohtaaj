import { Response } from 'express';
import * as challengesService from './challenges.service';
import { asyncHandler } from '../../common/middleware/asyncHandler';
import { IAuthenticatedRequest } from '../../common/types/auth.types';

/**
 * @route   GET /api/challenges
 * @desc    Get active challenges
 * @access  Public
 */
export const getActiveChallenges = asyncHandler(
  async (_req: IAuthenticatedRequest, res: Response) => {
    const challenges = await challengesService.getActiveChallenges();

    res.status(200).json({
      success: true,
      data: challenges,
    });
  }
);

/**
 * @route   GET /api/challenges/my-progress
 * @desc    Get user's progress on challenges
 * @access  Private
 */
export const getMyProgress = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const progress = await challengesService.getMyProgress(userId);

    res.status(200).json({
      success: true,
      data: progress,
    });
  }
);
