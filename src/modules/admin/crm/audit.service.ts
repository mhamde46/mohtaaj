import prisma from '../../../config/database.config';

export interface AuditLogData {
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Create an admin audit log entry
 */
export const createAuditLog = async (data: AuditLogData) => {
  return await prisma.adminAuditLog.create({
    data: {
      adminId: data.adminId,
      action: data.action,
      targetType: data.targetType,
      targetId: data.targetId,
      details: data.details || {},
      ipAddress: data.ipAddress || null,
      userAgent: data.userAgent || null,
    },
  });
};

/**
 * Get audit logs with pagination and filters
 */
export const getAuditLogs = async (options: {
  page?: number;
  limit?: number;
  adminId?: string;
  targetType?: string;
  startDate?: Date;
  endDate?: Date;
}) => {
  const { page = 1, limit = 50, adminId, targetType, startDate, endDate } = options;
  const skip = (page - 1) * limit;

  const where: any = {};

  if (adminId) where.adminId = adminId;
  if (targetType) where.targetType = targetType;
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = startDate;
    if (endDate) where.createdAt.lte = endDate;
  }

  const [logs, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.adminAuditLog.count({ where }),
  ]);

  return {
    logs,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get audit logs for a specific admin
 */
export const getAdminAuditHistory = async (adminId: string, limit: number = 100) => {
  return await prisma.adminAuditLog.findMany({
    where: { adminId },
    take: limit,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      action: true,
      targetType: true,
      targetId: true,
      details: true,
      createdAt: true,
    },
  });
};
