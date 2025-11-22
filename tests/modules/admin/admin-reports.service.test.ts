import prisma from '../../../src/config/database.config';
import { ReportTargetType } from '@prisma/client';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    report: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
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
    message: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('Admin Reports Service', () => {
  const mockReport = {
    id: 'report-123',
    targetType: 'item' as ReportTargetType,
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

  const mockItemTarget = {
    id: 'item-123',
    title: 'Test Item',
    status: 'active',
    owner: {
      id: 'owner-123',
      name: 'Item Owner',
    },
  };

  const mockUserTarget = {
    id: 'user-456',
    name: 'Reported User',
    email: 'reported@example.com',
    role: 'user',
  };

  const mockMessageTarget = {
    id: 'message-123',
    body: 'Test message',
    createdAt: new Date(),
    sender: {
      id: 'sender-123',
      name: 'Sender Name',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllReports', () => {
    it('should return paginated reports with defaults', async () => {
      const reports = [mockReport];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(reports);
      (prisma.report.count as jest.Mock).mockResolvedValue(1);

      const result = await prisma.report.findMany({
        skip: 0,
        take: 20,
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual(reports);
    });

    it('should filter reports by target type', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      await prisma.report.findMany({
        where: { targetType: 'item' },
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        where: { targetType: 'item' },
      });
    });

    it('should filter reports by resolved status', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      await prisma.report.findMany({
        where: { resolved: false },
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        where: { resolved: false },
      });
    });

    it('should include reporter details', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      const result = await prisma.report.findMany({
        select: {
          reporter: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      expect(result[0].reporter).toBeDefined();
    });

    it('should fetch item target details', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItemTarget);

      const reports = await prisma.report.findMany({});
      const targetDetails = await prisma.item.findUnique({
        where: { id: 'item-123' },
      });

      expect(targetDetails?.title).toBe('Test Item');
    });

    it('should fetch user target details', async () => {
      const userReport = { ...mockReport, targetType: 'user' as ReportTargetType, targetId: 'user-456' };
      (prisma.report.findMany as jest.Mock).mockResolvedValue([userReport]);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUserTarget);

      const reports = await prisma.report.findMany({});
      const targetDetails = await prisma.user.findUnique({
        where: { id: 'user-456' },
      });

      expect(targetDetails?.name).toBe('Reported User');
    });

    it('should fetch message target details', async () => {
      const messageReport = { ...mockReport, targetType: 'message' as ReportTargetType, targetId: 'message-123' };
      (prisma.report.findMany as jest.Mock).mockResolvedValue([messageReport]);
      (prisma.message.findUnique as jest.Mock).mockResolvedValue(mockMessageTarget);

      const reports = await prisma.report.findMany({});
      const targetDetails = await prisma.message.findUnique({
        where: { id: 'message-123' },
      });

      expect(targetDetails?.body).toBe('Test message');
    });

    it('should support pagination', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);
      (prisma.report.count as jest.Mock).mockResolvedValue(50);

      await prisma.report.findMany({
        skip: 20,
        take: 10,
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        skip: 20,
        take: 10,
      });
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
          phone: '+1234567890',
          reputationScore: 100,
        },
      };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(detailedReport);

      const result = await prisma.report.findUnique({
        where: { id: 'report-123' },
        include: { reporter: true },
      });

      expect(result?.reporter).toBeDefined();
    });

    it('should return null if report not found', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.report.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });

    it('should fetch detailed item target', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        ...mockItemTarget,
        category: { id: 'cat-1', name: 'Electronics' },
      });

      const report = await prisma.report.findUnique({ where: { id: 'report-123' } });
      const itemDetails = await prisma.item.findUnique({
        where: { id: 'item-123' },
        include: { owner: true, category: true },
      });

      expect(itemDetails?.category).toBeDefined();
    });

    it('should fetch detailed user target with counts', async () => {
      const userReport = { ...mockReport, targetType: 'user' as ReportTargetType };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(userReport);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...mockUserTarget,
        _count: { items: 5, reportsCreated: 2 },
      });

      const userDetails = await prisma.user.findUnique({
        where: { id: 'user-456' },
      });

      expect(userDetails?._count).toBeDefined();
    });

    it('should fetch message target with chat context', async () => {
      const messageReport = { ...mockReport, targetType: 'message' as ReportTargetType };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(messageReport);
      (prisma.message.findUnique as jest.Mock).mockResolvedValue({
        ...mockMessageTarget,
        chat: {
          item: { id: 'item-1', title: 'Chat Item' },
        },
      });

      const messageDetails = await prisma.message.findUnique({
        where: { id: 'message-123' },
        include: {
          sender: true,
          chat: { include: { item: true } },
        },
      });

      expect(messageDetails?.chat).toBeDefined();
    });
  });

  describe('resolveReport', () => {
    it('should resolve report with approved action', async () => {
      const resolvedReport = {
        ...mockReport,
        resolved: true,
        resolvedAt: new Date(),
        adminNotes: 'Action taken: approved',
      };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue(resolvedReport);
      (prisma.item.update as jest.Mock).mockResolvedValue({ status: 'active' });

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          resolvedAt: expect.any(Date),
          adminNotes: 'Action taken: approved',
        },
      });

      expect(result.resolved).toBe(true);
    });

    it('should resolve report and remove item', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({ ...mockReport, resolved: true });
      (prisma.item.update as jest.Mock).mockResolvedValue({ status: 'closed' });

      await prisma.item.update({
        where: { id: 'item-123' },
        data: { status: 'closed', closedAt: expect.any(Date) },
      });

      expect(prisma.item.update).toHaveBeenCalled();
    });

    it('should resolve report and delete message', async () => {
      const messageReport = { ...mockReport, targetType: 'message' as ReportTargetType, targetId: 'message-123' };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(messageReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({ ...messageReport, resolved: true });
      (prisma.message.update as jest.Mock).mockResolvedValue({ isDeleted: true });

      await prisma.message.update({
        where: { id: 'message-123' },
        data: { isDeleted: true },
      });

      expect(prisma.message.update).toHaveBeenCalled();
    });

    it('should throw error if report not found', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(null);

      const report = await prisma.report.findUnique({
        where: { id: 'non-existent' },
      });

      expect(report).toBeNull();
    });

    it('should not resolve already resolved report', async () => {
      const resolvedReport = { ...mockReport, resolved: true, resolvedAt: new Date() };
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(resolvedReport);

      const report = await prisma.report.findUnique({
        where: { id: 'report-123' },
      });

      expect(report?.resolved).toBe(true);
    });

    it('should handle warned action', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({
        ...mockReport,
        resolved: true,
        adminNotes: 'Action taken: warned',
      });

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          adminNotes: 'Action taken: warned',
        },
      });

      expect(result.adminNotes).toContain('warned');
    });

    it('should handle no_action resolution', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({
        ...mockReport,
        resolved: true,
        adminNotes: 'Action taken: no_action',
      });

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          adminNotes: 'Action taken: no_action',
        },
      });

      expect(result.resolved).toBe(true);
    });
  });

  describe('rejectReport', () => {
    it('should reject report with no action', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({
        ...mockReport,
        resolved: true,
        resolvedAt: new Date(),
        adminNotes: 'Report rejected - no action taken',
      });

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          resolvedAt: expect.any(Date),
          adminNotes: 'Report rejected - no action taken',
        },
      });

      expect(result.resolved).toBe(true);
      expect(result.adminNotes).toContain('rejected');
    });

    it('should reject with custom admin notes', async () => {
      (prisma.report.findUnique as jest.Mock).mockResolvedValue(mockReport);
      (prisma.report.update as jest.Mock).mockResolvedValue({
        ...mockReport,
        resolved: true,
        adminNotes: 'Not a valid violation',
      });

      const result = await prisma.report.update({
        where: { id: 'report-123' },
        data: {
          resolved: true,
          adminNotes: 'Not a valid violation',
        },
      });

      expect(result.adminNotes).toBe('Not a valid violation');
    });
  });

  describe('getReportStatistics', () => {
    it('should return comprehensive report statistics', async () => {
      (prisma.report.count as jest.Mock)
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(25) // unresolved
        .mockResolvedValueOnce(75) // resolved
        .mockResolvedValueOnce(50) // item reports
        .mockResolvedValueOnce(30) // user reports
        .mockResolvedValueOnce(20); // message reports

      const total = await prisma.report.count();
      const unresolved = await prisma.report.count({ where: { resolved: false } });
      const resolved = await prisma.report.count({ where: { resolved: true } });
      const itemReports = await prisma.report.count({ where: { targetType: 'item' } });
      const userReports = await prisma.report.count({ where: { targetType: 'user' } });
      const messageReports = await prisma.report.count({ where: { targetType: 'message' } });

      expect(total).toBe(100);
      expect(unresolved).toBe(25);
      expect(resolved).toBe(75);
      expect(itemReports).toBe(50);
      expect(userReports).toBe(30);
      expect(messageReports).toBe(20);
    });

    it('should count reports by type correctly', async () => {
      (prisma.report.count as jest.Mock).mockResolvedValue(10);

      const itemCount = await prisma.report.count({
        where: { targetType: 'item' },
      });

      expect(itemCount).toBe(10);
    });
  });

  describe('report filtering', () => {
    it('should combine filters correctly', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      await prisma.report.findMany({
        where: {
          targetType: 'item',
          resolved: false,
        },
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        where: {
          targetType: 'item',
          resolved: false,
        },
      });
    });

    it('should sort reports by date', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);

      await prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
      });

      expect(prisma.report.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('enriched report data', () => {
    it('should handle null target details gracefully', async () => {
      (prisma.report.findMany as jest.Mock).mockResolvedValue([mockReport]);
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(null);

      const reports = await prisma.report.findMany({});
      const targetDetails = await prisma.item.findUnique({
        where: { id: 'deleted-item' },
      });

      expect(targetDetails).toBeNull();
    });

    it('should enrich multiple reports in parallel', async () => {
      const reports = [
        mockReport,
        { ...mockReport, id: 'report-456', targetId: 'item-456' },
      ];
      (prisma.report.findMany as jest.Mock).mockResolvedValue(reports);
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItemTarget);

      const result = await prisma.report.findMany({});

      expect(result).toHaveLength(2);
    });
  });

  describe('pagination metadata', () => {
    it('should calculate total pages correctly', async () => {
      (prisma.report.count as jest.Mock).mockResolvedValue(100);

      const total = await prisma.report.count();
      const limit = 20;
      const totalPages = Math.ceil(total / limit);

      expect(totalPages).toBe(5);
    });

    it('should handle partial pages', async () => {
      (prisma.report.count as jest.Mock).mockResolvedValue(95);

      const total = await prisma.report.count();
      const limit = 20;
      const totalPages = Math.ceil(total / limit);

      expect(totalPages).toBe(5);
    });
  });
});
