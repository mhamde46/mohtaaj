import { Response } from 'express';
import { IAuthenticatedRequest } from '../../../../common/types/auth.types';
import * as adminReportsService from './admin-reports.service';
import { successResponse } from '../../../../common/utils/response.util';
import { asyncHandler } from '../../../../common/utils/async-handler.util';
import { createAuditLog } from '../audit.service';

/**
 * @route   GET /api/admin/crm/reports
 * @desc    Get all reports with pagination and filters
 * @access  Private (Admin only)
 */
export const getAllReportsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const options: any = {};

  if (req.query.page) options.page = parseInt(req.query.page as string);
  if (req.query.limit) options.limit = parseInt(req.query.limit as string);
  if (req.query.targetType) options.targetType = req.query.targetType;
  if (req.query.resolved === 'true') options.resolved = true;
  if (req.query.resolved === 'false') options.resolved = false;

  const result = await adminReportsService.getAllReports(options);
  return successResponse(res, result, 'Reports retrieved successfully');
});

/**
 * @route   GET /api/admin/crm/reports/:reportId
 * @desc    Get report details by ID
 * @access  Private (Admin only)
 */
export const getReportDetailsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;
  const report = await adminReportsService.getReportById(reportId!);
  return successResponse(res, report, 'Report details retrieved successfully');
});

/**
 * @route   POST /api/admin/crm/reports/:reportId/resolve
 * @desc    Resolve a report with action
 * @access  Private (Admin only)
 */
export const resolveReportController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;
  const { adminNotes, action } = req.body;
  const adminId = req.user!.userId;

  const report = await adminReportsService.resolveReport(reportId!, action, adminNotes);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'REPORT_RESOLVED',
    targetType: 'report',
    targetId: reportId!,
    details: { action, adminNotes },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, report, 'Report resolved successfully');
});

/**
 * @route   POST /api/admin/crm/reports/:reportId/reject
 * @desc    Reject a report (no action taken)
 * @access  Private (Admin only)
 */
export const rejectReportController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;
  const { adminNotes } = req.body;
  const adminId = req.user!.userId;

  const report = await adminReportsService.rejectReport(reportId!, adminNotes);

  // Create audit log
  const userAgent = req.get('user-agent');
  await createAuditLog({
    adminId,
    action: 'REPORT_REJECTED',
    targetType: 'report',
    targetId: reportId!,
    details: { adminNotes },
    ...(req.ip && { ipAddress: req.ip }),
    ...(userAgent && { userAgent }),
  });

  return successResponse(res, report, 'Report rejected successfully');
});

/**
 * @route   GET /api/admin/crm/reports/statistics
 * @desc    Get report statistics
 * @access  Private (Admin only)
 */
export const getReportStatisticsController = asyncHandler(async (req: IAuthenticatedRequest, res: Response) => {
  const statistics = await adminReportsService.getReportStatistics();
  return successResponse(res, statistics, 'Report statistics retrieved successfully');
});
