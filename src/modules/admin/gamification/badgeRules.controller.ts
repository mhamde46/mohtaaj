import { Request, Response } from 'express';
import * as badgeRulesService from './badgeRules.service';
import { asyncHandler } from '../../../common/middleware/asyncHandler';

/**
 * @route   POST /api/admin/gamification/badge-rules
 * @desc    Create a new badge rule
 * @access  Admin
 */
export const createBadgeRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await badgeRulesService.createBadgeRule(req.body);

    res.status(201).json({
      success: true,
      data: rule,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/badge-rules
 * @desc    Get all badge rules
 * @access  Admin
 */
export const getAllBadgeRules = asyncHandler(
  async (req: Request, res: Response) => {
    const { active, type } = req.query;

    const filters = {
      ...(active !== undefined && { active: active === 'true' }),
      ...(type && { type: type as any }),
    };

    const rules = await badgeRulesService.getAllBadgeRules(filters);

    res.status(200).json({
      success: true,
      data: rules,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/badge-rules/:id
 * @desc    Get badge rule by ID
 * @access  Admin
 */
export const getBadgeRuleById = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await badgeRulesService.getBadgeRuleById(req.params.id!);

    res.status(200).json({
      success: true,
      data: rule,
    });
  }
);

/**
 * @route   PATCH /api/admin/gamification/badge-rules/:id
 * @desc    Update a badge rule
 * @access  Admin
 */
export const updateBadgeRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await badgeRulesService.updateBadgeRule(
      req.params.id!,
      req.body
    );

    res.status(200).json({
      success: true,
      data: rule,
    });
  }
);

/**
 * @route   DELETE /api/admin/gamification/badge-rules/:id
 * @desc    Delete a badge rule
 * @access  Admin
 */
export const deleteBadgeRule = asyncHandler(
  async (req: Request, res: Response) => {
    await badgeRulesService.deleteBadgeRule(req.params.id!);

    res.status(200).json({
      success: true,
      message: 'Badge rule deleted successfully',
    });
  }
);

/**
 * @route   PATCH /api/admin/gamification/badge-rules/:id/toggle
 * @desc    Toggle badge rule active status
 * @access  Admin
 */
export const toggleBadgeRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await badgeRulesService.toggleBadgeRule(req.params.id!);

    res.status(200).json({
      success: true,
      data: rule,
    });
  }
);
