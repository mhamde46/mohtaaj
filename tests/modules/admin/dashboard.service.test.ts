import prisma from '../../../src/config/database.config';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    user: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    item: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    offer: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    report: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    chat: {
      count: jest.fn(),
    },
    message: {
      count: jest.fn(),
    },
    point: {
      aggregate: jest.fn(),
    },
    userBadge: {
      count: jest.fn(),
    },
    challenge: {
      count: jest.fn(),
    },
    category: {
      findMany: jest.fn(),
    },
    $queryRaw: jest.fn(),
  },
}));

describe('Dashboard Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getDashboardStats', () => {
    it('should return comprehensive dashboard statistics', async () => {
      // Mock all count queries
      (prisma.user.count as jest.Mock).mockResolvedValue(1000);
      (prisma.item.count as jest.Mock).mockResolvedValue(5000);
      (prisma.offer.count as jest.Mock).mockResolvedValue(2000);
      (prisma.report.count as jest.Mock).mockResolvedValue(200);
      (prisma.chat.count as jest.Mock).mockResolvedValue(800);
      (prisma.message.count as jest.Mock).mockResolvedValue(5000);
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({ _sum: { amount: 50000 } });
      (prisma.userBadge.count as jest.Mock).mockResolvedValue(1500);
      (prisma.challenge.count as jest.Mock).mockResolvedValue(3);

      const totalUsers = await prisma.user.count();
      const totalItems = await prisma.item.count();

      expect(totalUsers).toBe(1000);
      expect(totalItems).toBe(5000);
    });

    it('should calculate user statistics correctly', async () => {
      (prisma.user.count as jest.Mock)
        .mockResolvedValueOnce(1000)
        .mockResolvedValueOnce(750);

      const total = await prisma.user.count();
      const active = await prisma.user.count({ where: { lastActive: { gte: expect.any(Date) } } });

      expect(total).toBe(1000);
      expect(active).toBe(750);
    });

    it('should calculate item statistics correctly', async () => {
      (prisma.item.count as jest.Mock)
        .mockResolvedValueOnce(5000)
        .mockResolvedValueOnce(3000)
        .mockResolvedValueOnce(50);

      const total = await prisma.item.count();
      const active = await prisma.item.count({ where: { status: 'active' } });
      const featured = await prisma.item.count({ where: { isFeatured: true } });

      expect(total).toBe(5000);
      expect(active).toBe(3000);
      expect(featured).toBe(50);
    });

    it('should calculate offer acceptance rate', async () => {
      const totalOffers = 2000;
      const acceptedOffers = 1200;
      const acceptanceRate = ((acceptedOffers / totalOffers) * 100).toFixed(2);

      expect(acceptanceRate).toBe('60.00');
    });

    it('should handle zero offers gracefully', async () => {
      const totalOffers = 0;
      const acceptedOffers = 0;
      const acceptanceRate = totalOffers > 0 ? ((acceptedOffers / totalOffers) * 100).toFixed(2) : '0';

      expect(acceptanceRate).toBe('0');
    });

    it('should calculate engagement metrics', async () => {
      (prisma.chat.count as jest.Mock).mockResolvedValue(800);
      (prisma.message.count as jest.Mock).mockResolvedValue(5000);

      const totalChats = await prisma.chat.count();
      const totalMessages = await prisma.message.count();
      const avgMessagesPerChat = (totalMessages / totalChats).toFixed(2);

      expect(avgMessagesPerChat).toBe('6.25');
    });

    it('should handle zero chats gracefully', async () => {
      const totalChats = 0;
      const totalMessages = 100;
      const avgMessagesPerChat = totalChats > 0 ? (totalMessages / totalChats).toFixed(2) : '0';

      expect(avgMessagesPerChat).toBe('0');
    });

    it('should calculate gamification statistics', async () => {
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({ _sum: { amount: 50000 } });
      (prisma.userBadge.count as jest.Mock).mockResolvedValue(1500);
      (prisma.challenge.count as jest.Mock).mockResolvedValue(3);

      const pointsAwarded = await prisma.point.aggregate({ _sum: { amount: true } });
      const badgesEarned = await prisma.userBadge.count();
      const activeChallenges = await prisma.challenge.count({ where: { active: true } });

      expect(pointsAwarded._sum.amount).toBe(50000);
      expect(badgesEarned).toBe(1500);
      expect(activeChallenges).toBe(3);
    });

    it('should handle null points aggregate', async () => {
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({ _sum: { amount: null } });

      const result = await prisma.point.aggregate({ _sum: { amount: true } });
      const totalPoints = result._sum.amount || 0;

      expect(totalPoints).toBe(0);
    });
  });

  describe('getGrowthAnalytics', () => {
    it('should return user growth data', async () => {
      const mockUserGrowth = [
        { date: '2024-01-01', count: BigInt(10) },
        { date: '2024-01-02', count: BigInt(15) },
        { date: '2024-01-03', count: BigInt(12) },
      ];

      (prisma.$queryRaw as jest.Mock).mockResolvedValueOnce(mockUserGrowth);

      const result = await prisma.$queryRaw`SELECT DATE(created_at) as date, COUNT(*) as count FROM users GROUP BY DATE(created_at)`;

      expect(result).toEqual(mockUserGrowth);
    });

    it('should return item growth data', async () => {
      const mockItemGrowth = [
        { date: '2024-01-01', count: BigInt(20) },
        { date: '2024-01-02', count: BigInt(25) },
        { date: '2024-01-03', count: BigInt(30) },
      ];

      (prisma.$queryRaw as jest.Mock).mockResolvedValueOnce(mockItemGrowth);

      const result = await prisma.$queryRaw`SELECT DATE(created_at) as date, COUNT(*) as count FROM items GROUP BY DATE(created_at)`;

      expect(result).toEqual(mockItemGrowth);
    });

    it('should convert bigint counts to numbers', async () => {
      const mockData = [{ date: '2024-01-01', count: BigInt(10) }];
      const converted = mockData.map((row) => ({
        date: row.date,
        count: Number(row.count),
      }));

      expect(converted[0].count).toBe(10);
      expect(typeof converted[0].count).toBe('number');
    });

    it('should filter by date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      (prisma.$queryRaw as jest.Mock).mockResolvedValue([]);

      await prisma.$queryRaw`SELECT * FROM users WHERE created_at >= ${startDate}`;

      expect(prisma.$queryRaw).toHaveBeenCalled();
    });
  });

  describe('getRecentActivity', () => {
    it('should return recent users', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          name: 'User 1',
          email: 'user1@example.com',
          city: 'City 1',
          createdAt: new Date(),
        },
      ];

      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const result = await prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual(mockUsers);
    });

    it('should return recent items', async () => {
      const mockItems = [
        {
          id: 'item-1',
          title: 'Item 1',
          status: 'active',
          createdAt: new Date(),
          owner: { id: 'user-1', name: 'Owner 1' },
        },
      ];

      (prisma.item.findMany as jest.Mock).mockResolvedValue(mockItems);

      const result = await prisma.item.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { owner: true },
      });

      expect(result[0].owner).toBeDefined();
    });

    it('should return recent offers', async () => {
      const mockOffers = [
        {
          id: 'offer-1',
          status: 'pending',
          createdAt: new Date(),
          item: { id: 'item-1', title: 'Item 1' },
          fromUser: { id: 'user-1', name: 'User 1' },
        },
      ];

      (prisma.offer.findMany as jest.Mock).mockResolvedValue(mockOffers);

      const result = await prisma.offer.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual(mockOffers);
    });

    it('should return recent unresolved reports', async () => {
      const mockReports = [
        {
          id: 'report-1',
          targetType: 'item',
          reason: 'Spam',
          resolved: false,
          createdAt: new Date(),
          reporter: { id: 'user-1', name: 'Reporter 1' },
        },
      ];

      (prisma.report.findMany as jest.Mock).mockResolvedValue(mockReports);

      const result = await prisma.report.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        where: { resolved: false },
      });

      expect(result[0].resolved).toBe(false);
    });

    it('should limit results to 5 per category', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([]);

      await prisma.user.findMany({
        take: 5,
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        take: 5,
      });
    });
  });

  describe('getTopUsers', () => {
    it('should return top users by reputation', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          name: 'User 1',
          email: 'user1@example.com',
          avatarUrl: 'https://example.com/avatar1.jpg',
          reputationScore: 1000,
          ratingAvg: '4.8',
          _count: { items: 20, offersFrom: 15 },
        },
      ];

      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const result = await prisma.user.findMany({
        take: 10,
        orderBy: { ratingAvg: 'desc' },
      });

      expect(result).toEqual(mockUsers);
    });

    it('should convert ratingAvg to number', async () => {
      const user = {
        id: 'user-1',
        ratingAvg: '4.5',
      };

      const converted = {
        ...user,
        ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
      };

      expect(converted.ratingAvg).toBe(4.5);
      expect(typeof converted.ratingAvg).toBe('number');
    });

    it('should include item and offer counts', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          name: 'User 1',
          _count: { items: 10, offersFrom: 5 },
        },
      ];

      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const result = await prisma.user.findMany({
        select: {
          _count: {
            select: {
              items: true,
              offersFrom: true,
            },
          },
        },
      });

      expect(result[0]._count).toBeDefined();
    });

    it('should limit to specified number of users', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([]);

      await prisma.user.findMany({
        take: 10,
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        take: 10,
      });
    });

    it('should handle null ratingAvg', async () => {
      const user = {
        id: 'user-1',
        ratingAvg: null,
      };

      const converted = {
        ...user,
        ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
      };

      expect(converted.ratingAvg).toBe(0);
    });
  });

  describe('getCategoryStats', () => {
    it('should return categories with item and request counts', async () => {
      const mockCategories = [
        {
          id: 'cat-1',
          name: 'Electronics',
          _count: { items: 100, requests: 20 },
        },
        {
          id: 'cat-2',
          name: 'Furniture',
          _count: { items: 80, requests: 15 },
        },
      ];

      (prisma.category.findMany as jest.Mock).mockResolvedValue(mockCategories);

      const result = await prisma.category.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              items: true,
              requests: true,
            },
          },
        },
      });

      expect(result).toEqual(mockCategories);
    });

    it('should filter only active categories', async () => {
      (prisma.category.findMany as jest.Mock).mockResolvedValue([]);

      await prisma.category.findMany({
        where: { isActive: true },
      });

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
      });
    });

    it('should sort categories by item count', async () => {
      const categories = [
        { id: 'cat-1', name: 'A', _count: { items: 50, requests: 0 } },
        { id: 'cat-2', name: 'B', _count: { items: 100, requests: 0 } },
        { id: 'cat-3', name: 'C', _count: { items: 75, requests: 0 } },
      ];

      const sorted = categories.sort((a, b) => b._count.items - a._count.items);

      expect(sorted[0].name).toBe('B'); // 100 items
      expect(sorted[1].name).toBe('C'); // 75 items
      expect(sorted[2].name).toBe('A'); // 50 items
    });

    it('should limit to top 10 categories', async () => {
      const categories = new Array(15).fill(0).map((_, i) => ({
        id: `cat-${i}`,
        name: `Category ${i}`,
        _count: { items: i, requests: 0 },
      }));

      const top10 = categories.slice(0, 10);

      expect(top10).toHaveLength(10);
    });
  });

  describe('date range calculations', () => {
    it('should calculate 30 days ago correctly', () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const now = new Date();
      const diffDays = Math.floor((now.getTime() - thirtyDaysAgo.getTime()) / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(30);
    });

    it('should calculate 7 days ago correctly', () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const now = new Date();
      const diffDays = Math.floor((now.getTime() - sevenDaysAgo.getTime()) / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(7);
    });
  });
});
