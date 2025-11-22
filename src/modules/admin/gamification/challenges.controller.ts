import { Request, Response } from 'express';
import * as challengesService from '../../challenges/challenges.service';
import { asyncHandler } from '../../../common/middleware/asyncHandler';

/**
 * @route   POST /api/admin/gamification/challenges
 * @desc    Create a new challenge
 * @access  Admin
 */
export const createChallenge = asyncHandler(
  async (req: Request, res: Response) => {
    const data = {
      ...req.body,
      startDate: new Date(req.body.startDate),
      endDate: new Date(req.body.endDate),
    };

    const challenge = await challengesService.createChallenge(data);

    res.status(201).json({
      success: true,
      data: challenge,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/challenges
 * @desc    Get all challenges
 * @access  Admin
 */
export const getAllChallenges = asyncHandler(
  async (req: Request, res: Response) => {
    const { active, weekNumber } = req.query;

    const filters = {
      ...(active !== undefined && { active: active === 'true' }),
      ...(weekNumber && { weekNumber: parseInt(weekNumber as string) }),
    };

    const challenges = await challengesService.getAllChallenges(filters);

    res.status(200).json({
      success: true,
      data: challenges,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/challenges/:id
 * @desc    Get challenge by ID
 * @access  Admin
 */
export const getChallengeById = asyncHandler(
  async (req: Request, res: Response) => {
    const challenge = await challengesService.getChallengeById(req.params.id!);

    res.status(200).json({
      success: true,
      data: challenge,
    });
  }
);

/**
 * @route   PATCH /api/admin/gamification/challenges/:id
 * @desc    Update a challenge
 * @access  Admin
 */
export const updateChallenge = asyncHandler(
  async (req: Request, res: Response) => {
    const data = {
      ...req.body,
      ...(req.body.startDate && { startDate: new Date(req.body.startDate) }),
      ...(req.body.endDate && { endDate: new Date(req.body.endDate) }),
    };

    const challenge = await challengesService.updateChallenge(
      req.params.id!,
      data
    );

    res.status(200).json({
      success: true,
      data: challenge,
    });
  }
);

/**
 * @route   DELETE /api/admin/gamification/challenges/:id
 * @desc    Delete a challenge
 * @access  Admin
 */
export const deleteChallenge = asyncHandler(
  async (req: Request, res: Response) => {
    await challengesService.deleteChallenge(req.params.id!);

    res.status(200).json({
      success: true,
      message: 'Challenge deleted successfully',
    });
  }
);

/**
 * @route   GET /api/admin/gamification/challenges/:id/stats
 * @desc    Get challenge participation stats
 * @access  Admin
 */
export const getChallengeStats = asyncHandler(
  async (req: Request, res: Response) => {
    const stats = await challengesService.getChallengeStats(req.params.id!);

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

/**
 * @route   POST /api/admin/gamification/challenges/:id/clone
 * @desc    Clone a challenge for next week
 * @access  Admin
 */
export const cloneChallenge = asyncHandler(
  async (req: Request, res: Response) => {
    const { weekNumber, startDate, endDate } = req.body;

    const challenge = await challengesService.cloneChallenge(
      req.params.id!,
      weekNumber,
      new Date(startDate),
      new Date(endDate)
    );

    res.status(201).json({
      success: true,
      data: challenge,
    });
  }
);
