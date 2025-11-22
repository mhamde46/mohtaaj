import { Request, Response } from 'express';
import * as pointRulesService from './pointRules.service';
import { asyncHandler } from '../../../common/middleware/asyncHandler';

/**
 * @route   POST /api/admin/gamification/point-rules
 * @desc    Create a new point rule
 * @access  Admin
 */
export const createPointRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await pointRulesService.createPointRule(req.body);

    res.status(201).json({
      success: true,
      data: rule,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/point-rules
 * @desc    Get all point rules
 * @access  Admin
 */
export const getAllPointRules = asyncHandler(
  async (req: Request, res: Response) => {
    const { active, eventType } = req.query;

    const filters = {
      ...(active !== undefined && { active: active === 'true' }),
      ...(eventType && { eventType: eventType as string }),
    };

    const rules = await pointRulesService.getAllPointRules(filters);

    res.status(200).json({
      success: true,
      data: rules,
    });
  }
);

/**
 * @route   GET /api/admin/gamification/point-rules/:id
 * @desc    Get point rule by ID
 * @access  Admin
 */
export const getPointRuleById = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await pointRulesService.getPointRuleById(req.params.id!);

    res.status(200).json({
      success: true,
      data: rule,
    });
  }
);

/**
 * @route   PATCH /api/admin/gamification/point-rules/:id
 * @desc    Update a point rule
 * @access  Admin
 */
export const updatePointRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await pointRulesService.updatePointRule(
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
 * @route   DELETE /api/admin/gamification/point-rules/:id
 * @desc    Delete a point rule
 * @access  Admin
 */
export const deletePointRule = asyncHandler(
  async (req: Request, res: Response) => {
    await pointRulesService.deletePointRule(req.params.id!);

    res.status(200).json({
      success: true,
      message: 'Point rule deleted successfully',
    });
  }
);

/**
 * @route   PATCH /api/admin/gamification/point-rules/:id/toggle
 * @desc    Toggle point rule active status
 * @access  Admin
 */
export const togglePointRule = asyncHandler(
  async (req: Request, res: Response) => {
    const rule = await pointRulesService.togglePointRule(req.params.id!);

    res.status(200).json({
      success: true,
      data: rule,
    });
  }
);
