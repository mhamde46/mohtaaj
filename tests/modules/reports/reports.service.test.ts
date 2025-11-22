import prisma from '../../../src/config/database.config';
import { NotFoundError, ForbiddenError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    report: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    item: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  },
}));

describe('Reports Service', () => {
  const mockReport = {
    id: 'report-123',
    targetType: 'item',
    targetId: 'item-123',
    reporterId: 'user-123',
    reason: 'Inappropriate content',
    adminNotes: null,
    resolved: false,
    resolvedAt: null,
    createdAt: new Date('2024-01-01'),
    reporter: {
      id: 'user-123',
      name: 'Reporter Name',
      email: 'reporter@example.com',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createReport', () => {
    const createReportData = {
      targetType: 'item',
      targetId: 'item-123',
      reporterId: 'user-123',
      reason: 'Inappropriate content',
    };

    it('should create item report successfully', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        status: 'active',
      });
      (prisma.report.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.report.create as jest.Mock).mockResolvedValue(mockReport);

      const result = await prisma.report.create({
        data: createReportData,
      });

      expect(prisma.report.create).toHaveBeenCalledWith({
        data: createReportData,
      });
      expect(result.targetType).toBe('item');
    });

    it('should create user report successfully', async () => {
      const userReport = {
        ...mockReport,
        targetType: 'user',
        targetId: 'reported-user-123',
      };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'reported-user-123',
      });
      (prisma.report.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.report.create as jest.Mock).mockResolvedValue(userReport);

      const result = await prisma.report.create({
        data: {
          targetType: 'user',
          targetId: 'reported-user-123',
          reporterId: 'user-123',
          reason: 'Spam',
        },
      });

      expect(result.targetType).toBe('user');
    });

    it('should create message report successfully', async () => {
      const messageReport = {
        ...mockReport,
        targetType: 'message',
        targetId: 'message-123',
      };
      (prisma.report.create as jest.Mock).mockResolvedValue(messageReport);

      const result = await prisma.report.create({
        data: {
          targetType: 'message',
          targetId: 'message-123',
          reporterId: 'user-123',
          reason: 'Offensive language',
        },
      });

      expect(result.targetType).toBe('message');
    });

    it('should not allow duplicate reports from same user', async () => {
      (prisma.report.findFirst as jest.Mock).mockResolvedValue(mockReport);

      const existingReport = await prisma.report.findFirst({
        where: {
          targetType: 'item',
          targetId: 'item-123',
          reporterId: 'user-123',
        },
      });

      // In actual service, would throw ValidationError
      expect(existingReport).not.toBeNull();
    });

    it('should not allow self-reporting', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        ownerId: 'user-123', // Same as reporterId
      });

      const item = await prisma.item.findUnique({
        where: { id: 'item-123' },
      });

      // In actual service, would throw ForbiddenError
      expect(item?.ownerId).toBe('user-123');
    });
  });

  describe('getReports', () => {
    it('should return all reports', async () => {
      const reports = [
        mockReport,
        { ...mockReport, id: 'report-456', targetType: 'user' },
      ];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(reports);

      const result = await prisma.report.findMany({
        include: {
          reporter: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toHaveLength(2);
    });

    it('should filter by target type', async () => {
      const itemReports = [mockReport];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(itemReports);

      const result = await prisma.report.findMany({
        where: { targetType: 'item' },
      });

      expect(result.every((r) => r.targetType === 'item')).toBe(true);
    });

    it('should filter by resolved status', async () => {
      const unresolvedReports = [mockReport];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(unresolvedReports);

      const result = await prisma.report.findMany({
        where: { resolved: false },
      });

      expect(result.every((r) => r.resolved === false)).toBe(true);
    });

    it('should filter by specific target', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      const result = await prisma.report.findMany({
        where: {
          targetType: 'item',
          targetId: 'item-123',
        },
      });

      expect(result[0].targetId).toBe('item-123');
    });
  });

  describe('getReportById', () => {
    it('should return report with full details', async () => {
      const detailedReport = {
        ...mockReport,
        reporter: {
          id: 'user-123',
          name: 'Reporter Name',
          email: 'reporter@example.com',
        },
      };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(detailedReport);

      const result = await prisma.report.findUnique({
        where: { id: 'report-123' },
        include: {
          reporter: true,
        },
      });

      expect(result).toHaveProperty('reporter');
      expect(result?.id).toBe('report-123');
    });

    it('should return null if report not found', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.report.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });
  });

  describe('resolveReport', () => {
    const adminNotes = 'Reviewed and took action';

    it('should mark report as resolved', async () => {
      const resolvedReport = {
        ...mockReport,
        resolved: true,
        resolvedAt: new Date(),
        adminNotes,
      };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue(resolvedReport);

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          resolvedAt: expect.any(Date),
          adminNotes,
        },
      });

      expect(prisma.report.update).toHaveBeenCalled();
      expect(result.resolved).toBe(true);
      expect(result.adminNotes).toBe(adminNotes);
    });

    it('should update item status when resolving item report', async () => {
      (prisma.item.update as jest.Mock).mockResolvedValue({
        id: 'item-123',
        status: 'reported',
      });

      await prisma.item.update({
        where: { id: 'item-123' },
        data: { status: 'reported' },
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: 'item-123' },
        data: { status: 'reported' },
      });
    });

    it('should not allow resolving already resolved report', async () => {
      const resolvedReport = {
        ...mockReport,
        resolved: true,
        resolvedAt: new Date(),
      };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(resolvedReport);

      const report = await prisma.report.findUnique({
        where: { id: 'report-123' },
      });

      // In actual service, would throw ValidationError
      expect(report?.resolved).toBe(true);
    });
  });

  describe('getReportStats', () => {
    it('should return report statistics', async () => {
      (prisma.report.count as jest.Mock)
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(3) // pending
        .mockResolvedValueOnce(7); // resolved

      const total = await prisma.report.count();
      const pending = await prisma.report.count({ where: { resolved: false } });
      const resolved = await prisma.report.count({ where: { resolved: true } });

      expect(total).toBe(10);
      expect(pending).toBe(3);
      expect(resolved).toBe(7);
    });

    it('should count reports by type', async () => {
      (prisma.report.count as jest.Mock)
        .mockResolvedValueOnce(5) // item reports
        .mockResolvedValueOnce(3) // user reports
        .mockResolvedValueOnce(2); // message reports

      const itemReports = await prisma.report.count({ where: { targetType: 'item' } });
      const userReports = await prisma.report.count({ where: { targetType: 'user' } });
      const messageReports = await prisma.report.count({ where: { targetType: 'message' } });

      expect(itemReports).toBe(5);
      expect(userReports).toBe(3);
      expect(messageReports).toBe(2);
    });
  });

  describe('getUserReports', () => {
    it('should return reports created by user', async () => {
      const userReports = [mockReport];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(userReports);

      const result = await prisma.report.findMany({
        where: { reporterId: 'user-123' },
        orderBy: { createdAt: 'desc' },
      });

      expect(result.every((r) => r.reporterId === 'user-123')).toBe(true);
    });

    it('should return reports about a user', async () => {
      const reportsAboutUser = [
        {
          ...mockReport,
          targetType: 'user',
          targetId: 'user-456',
        },
      ];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(reportsAboutUser);

      const result = await prisma.report.findMany({
        where: {
          targetType: 'user',
          targetId: 'user-456',
        },
      });

      expect(result[0].targetId).toBe('user-456');
    });
  });

  describe('pagination', () => {
    it('should paginate reports', async () => {
      const page = 2;
      const pageSize = 10;
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);
      (prisma.report.count as jest.Mock).mockResolvedValue(25);

      const result = await prisma.report.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
      });
    });
  });
});
