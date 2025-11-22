import { Response } from 'express';
import * as reportService from './reports.service';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { CreateReportInput } from './reports.validators';

// Create Report
export const createReportController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const reporterId = req.user?.userId;

    if (!reporterId) {
      throw new Error('User ID is required');
    }

    const data: CreateReportInput = req.body;

    const report = await reportService.createReport(reporterId, data);

    sendSuccess(
      res,
      {
        report,
        message: 'Report submitted successfully. Our team will review it shortly.',
      },
      201
    );
  }
);

// Get My Reports
export const getMyReportsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    const result = await reportService.getMyReports(userId, page, limit);

    sendSuccess(res, result, 200);
  }
);
