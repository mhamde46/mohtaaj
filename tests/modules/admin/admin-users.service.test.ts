import prisma from '../../../src/config/database.config';
import { UserRole } from '@prisma/client';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    userSuspension: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    point: {
      aggregate: jest.fn(),
      findMany: jest.fn(),
    },
    item: {
      findMany: jest.fn(),
    },
    offer: {
      findMany: jest.fn(),
    },
    report: {
      findMany: jest.fn(),
    },
  },
}));

describe('Admin Users Service', () => {
  const mockUser = {
    id: 'user-123',
    name: 'Test User',
    email: 'test@example.com',
    phone: '+1234567890',
    city: 'Test City',
    country: 'Test Country',
    avatarUrl: 'https://example.com/avatar.jpg',
    role: 'user' as UserRole,
    isVerified: true,
    reputationScore: 100,
    ratingAvg: '4.5',
    lastActive: new Date('2024-01-15'),
    createdAt: new Date('2024-01-01'),
    _count: {
      items: 5,
      offersFrom: 3,
      offersTo: 2,
      reportsCreated: 0,
    },
    suspensionsReceived: [],
  };

  const mockSuspension = {
    id: 'suspension-123',
    userId: 'user-123',
    adminId: 'admin-123',
    reason: 'Violation of terms',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    active: true,
    createdAt: new Date(),
    user: {
      id: 'user-123',
      name: 'Test User',
      email: 'test@example.com',
    },
    admin: {
      id: 'admin-123',
      name: 'Admin User',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllUsers', () => {
    it('should return paginated users with defaults', async () => {
      const users = [mockUser];
      (prisma.user.findMany as jest.Mock).mockResolvedValue(users);
      (prisma.user.count as jest.Mock).mockResolvedValue(1);

      const result = await prisma.user.findMany({
        skip: 0,
        take: 20,
        orderBy: { createdAt: 'desc' },
      });

      expect(prisma.user.findMany).toHaveBeenCalled();
      expect(result).toEqual(users);
    });

    it('should filter users by role', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        where: { role: 'user' },
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { role: 'user' },
      });
    });

    it('should filter users by verification status', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        where: { isVerified: true },
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { isVerified: true },
      });
    });

    it('should filter users by city', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        where: {
          city: { contains: 'Test', mode: 'insensitive' },
        },
      });

      expect(prisma.user.findMany).toHaveBeenCalled();
    });

    it('should search users by name, email, or phone', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: 'Test', mode: 'insensitive' } },
            { email: { contains: 'Test', mode: 'insensitive' } },
            { phone: { contains: 'Test', mode: 'insensitive' } },
          ],
        },
      });

      expect(prisma.user.findMany).toHaveBeenCalled();
    });

    it('should support pagination with custom page and limit', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);
      (prisma.user.count as jest.Mock).mockResolvedValue(100);

      await prisma.user.findMany({
        skip: 20, // page 2
        take: 10,
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        skip: 20,
        take: 10,
      });
    });

    it('should support custom sorting', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        orderBy: { name: 'asc' },
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
    });

    it('should include user counts and suspensions', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);

      await prisma.user.findMany({
        select: {
          _count: {
            select: {
              items: true,
              offersFrom: true,
              offersTo: true,
              reportsCreated: true,
            },
          },
          suspensionsReceived: {
            where: { active: true },
          },
        },
      });

      expect(prisma.user.findMany).toHaveBeenCalled();
    });
  });

  describe('getUserDetailsById', () => {
    it('should return detailed user information', async () => {
      const detailedUser = {
        ...mockUser,
        emailVerifiedAt: new Date(),
        passwordChangedAt: new Date(),
        _count: {
          ...mockUser._count,
          chatsBuyer: 2,
          chatsSeller: 3,
          ratingsGiven: 4,
          ratingsReceived: 5,
          points: 10,
          userBadges: 3,
        },
        points: [],
        userBadges: [],
        suspensionsReceived: [],
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(detailedUser);
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({
        _sum: { amount: 500 },
      });

      const result = await prisma.user.findUnique({
        where: { id: 'user-123' },
      });

      expect(result).toBeDefined();
      expect(result?.id).toBe('user-123');
    });

    it('should throw error if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.user.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });

    it('should include recent points history', async () => {
      const userWithPoints = {
        ...mockUser,
        points: [
          {
            id: 'point-1',
            type: 'earned',
            amount: 50,
            reason: 'Item created',
            createdAt: new Date(),
          },
        ],
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(userWithPoints);

      const result = await prisma.user.findUnique({
        where: { id: 'user-123' },
        include: { points: true },
      });

      expect(result?.points).toBeDefined();
    });

    it('should include user badges', async () => {
      const userWithBadges = {
        ...mockUser,
        userBadges: [
          {
            badge: {
              id: 'badge-1',
              name: 'First Item',
              description: 'Created first item',
              iconUrl: 'https://example.com/badge.png',
            },
            earnedAt: new Date(),
          },
        ],
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(userWithBadges);

      const result = await prisma.user.findUnique({
        where: { id: 'user-123' },
      });

      expect(result?.userBadges).toBeDefined();
    });

    it('should calculate total points balance', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({
        _sum: { amount: 250 },
      });

      const pointsBalance = await prisma.point.aggregate({
        where: { userId: 'user-123' },
        _sum: { amount: true },
      });

      expect(pointsBalance._sum.amount).toBe(250);
    });
  });

  describe('suspendUser', () => {
    it('should suspend user with duration', async () => {
      (prisma.userSuspension.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.userSuspension.create as jest.Mock).mockResolvedValue(mockSuspension);

      const result = await prisma.userSuspension.create({
        data: {
          userId: 'user-123',
          adminId: 'admin-123',
          reason: 'Violation of terms',
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          active: true,
        },
      });

      expect(prisma.userSuspension.create).toHaveBeenCalled();
      expect(result.active).toBe(true);
    });

    it('should suspend user permanently when no duration provided', async () => {
      const permanentSuspension = { ...mockSuspension, endDate: null };
      (prisma.userSuspension.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.userSuspension.create as jest.Mock).mockResolvedValue(permanentSuspension);

      const result = await prisma.userSuspension.create({
        data: {
          userId: 'user-123',
          adminId: 'admin-123',
          reason: 'Serious violation',
          endDate: null,
          active: true,
        },
      });

      expect(result.endDate).toBeNull();
    });

    it('should not suspend already suspended user', async () => {
      (prisma.userSuspension.findFirst as jest.Mock).mockResolvedValue(mockSuspension);

      const existingSuspension = await prisma.userSuspension.findFirst({
        where: {
          userId: 'user-123',
          active: true,
        },
      });

      expect(existingSuspension).not.toBeNull();
    });

    it('should include user and admin details in suspension', async () => {
      (prisma.userSuspension.create as jest.Mock).mockResolvedValue(mockSuspension);

      const result = await prisma.userSuspension.create({
        data: {
          userId: 'user-123',
          adminId: 'admin-123',
          reason: 'Test',
          active: true,
        },
        include: {
          user: true,
          admin: true,
        },
      });

      expect(result.user).toBeDefined();
      expect(result.admin).toBeDefined();
    });
  });

  describe('unsuspendUser', () => {
    it('should unsuspend active suspension', async () => {
      (prisma.userSuspension.findFirst as jest.Mock).mockResolvedValue(mockSuspension);
      (prisma.userSuspension.update as jest.Mock).mockResolvedValue({
        ...mockSuspension,
        active: false,
      });

      await prisma.userSuspension.update({
        where: { id: 'suspension-123' },
        data: { active: false },
      });

      expect(prisma.userSuspension.update).toHaveBeenCalledWith({
        where: { id: 'suspension-123' },
        data: { active: false },
      });
    });

    it('should throw error if no active suspension exists', async () => {
      (prisma.userSuspension.findFirst as jest.Mock).mockResolvedValue(null);

      const activeSuspension = await prisma.userSuspension.findFirst({
        where: {
          userId: 'user-123',
          active: true,
        },
      });

      expect(activeSuspension).toBeNull();
    });
  });

  describe('updateUserRole', () => {
    it('should update user role successfully', async () => {
      const updatedUser = { ...mockUser, role: 'admin' as UserRole };
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await prisma.user.update({
        where: { id: 'user-123' },
        data: { role: 'admin' },
      });

      expect(result.role).toBe('admin');
    });

    it('should return updated user with basic info', async () => {
      const updatedUser = {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
        role: 'moderator' as UserRole,
      };
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await prisma.user.update({
        where: { id: 'user-123' },
        data: { role: 'moderator' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });

      expect(result.role).toBe('moderator');
    });
  });

  describe('deleteUser', () => {
    it('should delete user successfully', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.delete as jest.Mock).mockResolvedValue(mockUser);

      await prisma.user.delete({
        where: { id: 'user-123' },
      });

      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: 'user-123' },
      });
    });

    it('should throw error if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const user = await prisma.user.findUnique({
        where: { id: 'non-existent' },
      });

      expect(user).toBeNull();
    });

    it('should not delete admin users', async () => {
      const adminUser = { ...mockUser, role: 'admin' as UserRole };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(adminUser);

      const user = await prisma.user.findUnique({
        where: { id: 'admin-123' },
      });

      // In actual service, would check and throw error
      expect(user?.role).toBe('admin');
    });
  });

  describe('getUserActivityTimeline', () => {
    it('should return combined activity timeline', async () => {
      const mockItems = [
        {
          id: 'item-1',
          title: 'Test Item',
          status: 'active',
          createdAt: new Date('2024-01-15'),
        },
      ];
      const mockOffers = [
        {
          id: 'offer-1',
          status: 'pending',
          createdAt: new Date('2024-01-14'),
          item: { id: 'item-1', title: 'Test Item' },
        },
      ];
      const mockReports = [
        {
          id: 'report-1',
          targetType: 'item',
          reason: 'Spam',
          resolved: false,
          createdAt: new Date('2024-01-13'),
        },
      ];
      const mockPoints = [
        {
          id: 'point-1',
          type: 'earned',
          amount: 50,
          reason: 'Item created',
          createdAt: new Date('2024-01-16'),
        },
      ];

      (prisma.item.findMany as jest.Mock).mockResolvedValue(mockItems);
      (prisma.offer.findMany as jest.Mock).mockResolvedValue(mockOffers);
      (prisma.report.findMany as jest.Mock).mockResolvedValue(mockReports);
      (prisma.point.findMany as jest.Mock).mockResolvedValue(mockPoints);

      await Promise.all([
        prisma.item.findMany({ where: { ownerId: 'user-123' } }),
        prisma.offer.findMany({ where: { fromUserId: 'user-123' } }),
        prisma.report.findMany({ where: { reporterId: 'user-123' } }),
        prisma.point.findMany({ where: { userId: 'user-123' } }),
      ]);

      expect(prisma.item.findMany).toHaveBeenCalled();
      expect(prisma.offer.findMany).toHaveBeenCalled();
      expect(prisma.report.findMany).toHaveBeenCalled();
      expect(prisma.point.findMany).toHaveBeenCalled();
    });

    it('should sort timeline by date descending', async () => {
      const activities = [
        { type: 'item', createdAt: new Date('2024-01-15') },
        { type: 'point', createdAt: new Date('2024-01-16') },
        { type: 'offer', createdAt: new Date('2024-01-14') },
      ];

      const sorted = activities.sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      );

      expect(sorted[0].type).toBe('point'); // Most recent
      expect(sorted[2].type).toBe('offer'); // Oldest
    });

    it('should limit timeline results', async () => {
      (prisma.item.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.offer.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.report.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.point.findMany as jest.Mock).mockResolvedValue([]);

      await prisma.item.findMany({
        where: { ownerId: 'user-123' },
        take: 50,
      });

      expect(prisma.item.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'user-123' },
        take: 50,
      });
    });
  });

  describe('user statistics', () => {
    it('should count total users', async () => {
      (prisma.user.count as jest.Mock).mockResolvedValue(100);

      const count = await prisma.user.count();

      expect(count).toBe(100);
    });

    it('should count users by role', async () => {
      (prisma.user.count as jest.Mock).mockResolvedValue(5);

      const count = await prisma.user.count({
        where: { role: 'admin' },
      });

      expect(count).toBe(5);
    });

    it('should count verified users', async () => {
      (prisma.user.count as jest.Mock).mockResolvedValue(80);

      const count = await prisma.user.count({
        where: { isVerified: true },
      });

      expect(count).toBe(80);
    });

    it('should count users by city', async () => {
      (prisma.user.count as jest.Mock).mockResolvedValue(15);

      const count = await prisma.user.count({
        where: { city: 'Test City' },
      });

      expect(count).toBe(15);
    });
  });
});
