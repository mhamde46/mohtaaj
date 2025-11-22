import { ReportTargetType } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ValidationError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';
import { CreateReportInput } from './reports.validators';

// Report Response Interface
export interface IReportResponse {
  id: string;
  targetType: string;
  targetId: string;
  reporterId: string;
  reason: string;
  resolved: boolean;
  createdAt: Date;
  resolvedAt: Date | null;
  reporter?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

// Sanitize Report Response
const sanitizeReport = (report: any): IReportResponse => {
  return {
    id: report.id,
    targetType: report.targetType,
    targetId: report.targetId,
    reporterId: report.reporterId,
    reason: report.reason,
    resolved: report.resolved,
    createdAt: report.createdAt,
    resolvedAt: report.resolvedAt,
    ...(report.reporter && {
      reporter: {
        id: report.reporter.id,
        name: report.reporter.name,
        avatarUrl: report.reporter.avatarUrl,
      },
    }),
  };
};

// Create Report
export const createReport = async (
  reporterId: string,
  data: CreateReportInput
): Promise<IReportResponse> => {
  // Validate reporter exists
  const reporter = await prisma.user.findUnique({
    where: { id: reporterId },
  });

  if (!reporter) {
    throw new NotFoundError('Reporter user not found');
  }

  // Validate target exists based on type
  if (data.targetType === ReportTargetType.item) {
    const item = await prisma.item.findUnique({
      where: { id: data.targetId },
    });
    if (!item) {
      throw new NotFoundError('Item not found');
    }
    // Prevent self-reporting
    if (item.ownerId === reporterId) {
      throw new ValidationError('You cannot report your own item');
    }
  } else if (data.targetType === ReportTargetType.user) {
    const user = await prisma.user.findUnique({
      where: { id: data.targetId },
    });
    if (!user) {
      throw new NotFoundError('User not found');
    }
    // Prevent self-reporting
    if (data.targetId === reporterId) {
      throw new ValidationError('You cannot report yourself');
    }
  } else if (data.targetType === ReportTargetType.message) {
    const message = await prisma.message.findUnique({
      where: { id: data.targetId },
    });
    if (!message) {
      throw new NotFoundError('Message not found');
    }
    // Prevent self-reporting
    if (message.senderId === reporterId) {
      throw new ValidationError('You cannot report your own message');
    }
  }

  // Check if reporter already reported this target
  const existingReport = await prisma.report.findFirst({
    where: {
      reporterId,
      targetType: data.targetType,
      targetId: data.targetId,
    },
  });

  if (existingReport) {
    throw new ValidationError('You have already reported this content');
  }

  // Create report
  const report = await prisma.report.create({
    data: {
      reporterId,
      targetType: data.targetType,
      targetId: data.targetId,
      reason: data.reason,
      resolved: false,
    },
    include: {
      reporter: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },
    },
  });

  return sanitizeReport(report);
};

// Get User's Reports
export const getMyReports = async (
  userId: string,
  page: number = 1,
  limit: number = 20
): Promise<IPaginatedResponse<IReportResponse>> => {
  const skip = (page - 1) * limit;

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where: {
        reporterId: userId,
      },
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.report.count({
      where: {
        reporterId: userId,
      },
    }),
  ]);

  return {
    items: reports.map(sanitizeReport),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
