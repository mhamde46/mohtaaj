import prisma from '../../../../config/database.config';
import { ReportTargetType } from '@prisma/client';

/**
 * Get all reports with pagination and filters
 */
export const getAllReports = async (options: {
  page?: number;
  limit?: number;
  targetType?: ReportTargetType;
  resolved?: boolean;
}) => {
  const { page = 1, limit = 20, targetType, resolved } = options;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (targetType) where.targetType = targetType;
  if (typeof resolved === 'boolean') where.resolved = resolved;

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        reason: true,
        adminNotes: true,
        resolved: true,
        resolvedAt: true,
        createdAt: true,
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.report.count({ where }),
  ]);

  // Fetch target details based on type
  const enrichedReports = await Promise.all(
    reports.map(async (report) => {
      let targetDetails = null;

      if (report.targetType === 'item') {
        targetDetails = await prisma.item.findUnique({
          where: { id: report.targetId },
          select: {
            id: true,
            title: true,
            status: true,
            owner: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });
      } else if (report.targetType === 'user') {
        targetDetails = await prisma.user.findUnique({
          where: { id: report.targetId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        });
      } else if (report.targetType === 'message') {
        targetDetails = await prisma.message.findUnique({
          where: { id: report.targetId },
          select: {
            id: true,
            body: true,
            createdAt: true,
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });
      }

      return {
        ...report,
        targetDetails,
      };
    })
  );

  return {
    reports: enrichedReports,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get report details by ID
 */
export const getReportById = async (reportId: string) => {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      reporter: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          reputationScore: true,
        },
      },
    },
  });

  if (!report) {
    throw new Error('Report not found');
  }

  // Fetch target details
  let targetDetails = null;

  if (report.targetType === 'item') {
    targetDetails = await prisma.item.findUnique({
      where: { id: report.targetId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
      },
    });
  } else if (report.targetType === 'user') {
    targetDetails = await prisma.user.findUnique({
      where: { id: report.targetId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        reputationScore: true,
        createdAt: true,
        _count: {
          select: {
            items: true,
            reportsCreated: true,
          },
        },
      },
    });
  } else if (report.targetType === 'message') {
    targetDetails = await prisma.message.findUnique({
      where: { id: report.targetId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        chat: {
          include: {
            item: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });
  }

  return {
    ...report,
    targetDetails,
  };
};

/**
 * Resolve a report with action taken
 */
export const resolveReport = async (
  reportId: string,
  action: 'approved' | 'removed' | 'warned' | 'no_action',
  adminNotes?: string
) => {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw new Error('Report not found');
  }

  if (report.resolved) {
    throw new Error('Report is already resolved');
  }

  // Update report
  const updatedReport = await prisma.report.update({
    where: { id: reportId },
    data: {
      resolved: true,
      resolvedAt: new Date(),
      adminNotes: adminNotes || `Action taken: ${action}`,
    },
  });

  // Take action based on type
  if (action === 'removed') {
    if (report.targetType === 'item') {
      await prisma.item.update({
        where: { id: report.targetId },
        data: { status: 'closed', closedAt: new Date() },
      });
    } else if (report.targetType === 'message') {
      await prisma.message.update({
        where: { id: report.targetId },
        data: { isDeleted: true },
      });
    }
  } else if (action === 'approved') {
    if (report.targetType === 'item') {
      await prisma.item.update({
        where: { id: report.targetId },
        data: { status: 'active' },
      });
    }
  }

  return updatedReport;
};

/**
 * Reject a report (mark as resolved with no action)
 */
export const rejectReport = async (reportId: string, adminNotes?: string) => {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw new Error('Report not found');
  }

  if (report.resolved) {
    throw new Error('Report is already resolved');
  }

  const updatedReport = await prisma.report.update({
    where: { id: reportId },
    data: {
      resolved: true,
      resolvedAt: new Date(),
      adminNotes: adminNotes || 'Report rejected - no action taken',
    },
  });

  return updatedReport;
};

/**
 * Get report statistics
 */
export const getReportStatistics = async () => {
  const [
    totalReports,
    unresolvedReports,
    resolvedReports,
    itemReports,
    userReports,
    messageReports,
  ] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { resolved: false } }),
    prisma.report.count({ where: { resolved: true } }),
    prisma.report.count({ where: { targetType: 'item' } }),
    prisma.report.count({ where: { targetType: 'user' } }),
    prisma.report.count({ where: { targetType: 'message' } }),
  ]);

  return {
    total: totalReports,
    unresolved: unresolvedReports,
    resolved: resolvedReports,
    byType: {
      item: itemReports,
      user: userReports,
      message: messageReports,
    },
  };
};
