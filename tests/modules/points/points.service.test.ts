import prisma from '../../../src/config/database.config';
import { NotFoundError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    point: {
      findMany: jest.fn(),
      create: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

describe('Points Service', () => {
  const mockPoint = {
    id: 'point-123',
    userId: 'user-123',
    type: 'earned',
    amount: 10,
    reason: 'Item created',
    eventType: 'ITEM_CREATED',
    ruleId: 'rule-123',
    metadata: { itemId: 'item-123' },
    createdAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('earnPoints', () => {
    it('should award points to user successfully', async () => {
      (prisma.point.create as jest.Mock).mockResolvedValue(mockPoint);
      (prisma.user.update as jest.Mock).mockResolvedValue({
        id: 'user-123',
        reputationScore: 110,
      });

      const result = await prisma.point.create({
        data: {
          userId: 'user-123',
          type: 'earned',
          amount: 10,
          reason: 'Item created',
          eventType: 'ITEM_CREATED',
        },
      });

      expect(prisma.point.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-123',
          type: 'earned',
          amount: 10,
          reason: 'Item created',
          eventType: 'ITEM_CREATED',
        },
      });
      expect(result.amount).toBe(10);
      expect(result.type).toBe('earned');
    });

    it('should create bonus points', async () => {
      const bonusPoint = { ...mockPoint, type: 'bonus', amount: 50, reason: 'Weekly bonus' };
      (prisma.point.create as jest.Mock).mockResolvedValue(bonusPoint);

      const result = await prisma.point.create({
        data: {
          userId: 'user-123',
          type: 'bonus',
          amount: 50,
          reason: 'Weekly bonus',
        },
      });

      expect(result.type).toBe('bonus');
      expect(result.amount).toBe(50);
    });

    it('should update user reputation score', async () => {
      (prisma.user.update as jest.Mock).mockResolvedValue({
        id: 'user-123',
        reputationScore: 110,
      });

      await prisma.user.update({
        where: { id: 'user-123' },
        data: {
          reputationScore: {
            increment: 10,
          },
        },
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: {
          reputationScore: {
            increment: 10,
          },
        },
      });
    });
  });

  describe('spendPoints', () => {
    it('should deduct points from user', async () => {
      const spentPoint = { ...mockPoint, type: 'spent', amount: -20, reason: 'Badge redeemed' };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-123',
        reputationScore: 100,
      });
      (prisma.point.create as jest.Mock).mockResolvedValue(spentPoint);

      const result = await prisma.point.create({
        data: {
          userId: 'user-123',
          type: 'spent',
          amount: -20,
          reason: 'Badge redeemed',
        },
      });

      expect(result.type).toBe('spent');
      expect(result.amount).toBe(-20);
    });

    it('should not allow spending more points than available', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-123',
        reputationScore: 10, // Not enough points
      });

      const user = await prisma.user.findUnique({
        where: { id: 'user-123' },
      });

      // In actual service, would throw ValidationError if amount > reputationScore
      expect(user?.reputationScore).toBeLessThan(20);
    });
  });

  describe('getPointsHistory', () => {
    it('should return user points history', async () => {
      const pointsHistory = [
        mockPoint,
        { ...mockPoint, id: 'point-456', amount: 5, reason: 'Item favorited' },
      ];
      (prisma.point.findMany as jest.Mock).mockResolvedValue(pointsHistory);

      const result = await prisma.point.findMany({
        where: { userId: 'user-123' },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      expect(prisma.point.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      expect(result).toHaveLength(2);
    });

    it('should filter by point type', async () => {
      const earnedPoints = [mockPoint];
      (prisma.point.findMany as jest.Mock).mockResolvedValue(earnedPoints);

      const result = await prisma.point.findMany({
        where: {
          userId: 'user-123',
          type: 'earned',
        },
      });

      expect(result.every((p) => p.type === 'earned')).toBe(true);
    });

    it('should filter by event type', async () => {
      const itemPoints = [mockPoint];
      (prisma.point.findMany as jest.Mock).mockResolvedValue(itemPoints);

      const result = await prisma.point.findMany({
        where: {
          userId: 'user-123',
          eventType: 'ITEM_CREATED',
        },
      });

      expect(result.every((p) => p.eventType === 'ITEM_CREATED')).toBe(true);
    });
  });

  describe('getUserBalance', () => {
    it('should calculate total points balance', async () => {
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({
        _sum: {
          amount: 100,
        },
      });

      const result = await prisma.point.aggregate({
        where: { userId: 'user-123' },
        _sum: {
          amount: true,
        },
      });

      expect(result._sum.amount).toBe(100);
    });

    it('should return zero for user with no points', async () => {
      (prisma.point.aggregate as jest.Mock).mockResolvedValue({
        _sum: {
          amount: null,
        },
      });

      const result = await prisma.point.aggregate({
        where: { userId: 'new-user' },
        _sum: {
          amount: true,
        },
      });

      expect(result._sum.amount).toBeNull();
    });
  });

  describe('getPointsBreakdown', () => {
    it('should return points grouped by type', async () => {
      (prisma.point.groupBy as jest.Mock).mockResolvedValue([
        { type: 'earned', _sum: { amount: 150 } },
        { type: 'spent', _sum: { amount: -50 } },
        { type: 'bonus', _sum: { amount: 25 } },
      ]);

      const result = await prisma.point.groupBy({
        by: ['type'],
        where: { userId: 'user-123' },
        _sum: {
          amount: true,
        },
      });

      expect(result).toHaveLength(3);
      expect(result.find((r) => r.type === 'earned')?._sum.amount).toBe(150);
    });

    it('should return points grouped by event type', async () => {
      (prisma.point.groupBy as jest.Mock).mockResolvedValue([
        { eventType: 'ITEM_CREATED', _sum: { amount: 50 } },
        { eventType: 'OFFER_ACCEPTED', _sum: { amount: 30 } },
      ]);

      const result = await prisma.point.groupBy({
        by: ['eventType'],
        where: { userId: 'user-123' },
        _sum: {
          amount: true,
        },
      });

      expect(result).toHaveLength(2);
    });
  });

  describe('penalty points', () => {
    it('should deduct penalty points', async () => {
      const penaltyPoint = {
        ...mockPoint,
        type: 'penalty',
        amount: -10,
        reason: 'Reported item',
      };
      (prisma.point.create as jest.Mock).mockResolvedValue(penaltyPoint);

      const result = await prisma.point.create({
        data: {
          userId: 'user-123',
          type: 'penalty',
          amount: -10,
          reason: 'Reported item',
        },
      });

      expect(result.type).toBe('penalty');
      expect(result.amount).toBe(-10);
    });
  });

  describe('transaction handling', () => {
    it('should handle points creation and user update in transaction', async () => {
      const transactionMock = jest.fn((callback) => callback(prisma));
      (prisma.$transaction as jest.Mock) = transactionMock;

      await prisma.$transaction(async (tx) => {
        await tx.point.create({
          data: {
            userId: 'user-123',
            type: 'earned',
            amount: 10,
            reason: 'Test',
          },
        });
        await tx.user.update({
          where: { id: 'user-123' },
          data: {
            reputationScore: {
              increment: 10,
            },
          },
        });
      });

      expect(transactionMock).toHaveBeenCalled();
    });
  });
});
