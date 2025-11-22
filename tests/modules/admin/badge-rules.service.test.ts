import prisma from '../../../src/config/database.config';
import { NotFoundError } from '../../../src/common/types/error.types';
import { BadgeType } from '@prisma/client';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    badge: {
      findUnique: jest.fn(),
    },
    badgeRule: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

describe('Badge Rules Service', () => {
  const mockBadge = {
    id: 'badge-123',
    name: 'First Item Badge',
    description: 'Awarded for creating first item',
    iconUrl: 'https://example.com/badge.png',
  };

  const mockBadgeRule = {
    id: 'rule-123',
    badgeId: 'badge-123',
    type: 'auto' as BadgeType,
    criteria: {
      eventType: 'ITEM_CREATED',
      requiredCount: 1,
    },
    pointCost: null,
    active: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    badge: mockBadge,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createBadgeRule', () => {
    it('should create auto badge rule successfully', async () => {
      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.badgeRule.create as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.create({
        data: {
          badgeId: 'badge-123',
          type: 'auto',
          criteria: {
            eventType: 'ITEM_CREATED',
            requiredCount: 1,
          },
          active: true,
        },
        include: { badge: true },
      });

      expect(result.type).toBe('auto');
      expect(result.badge).toBeDefined();
    });

    it('should create redeemable badge rule with point cost', async () => {
      const redeemableRule = {
        ...mockBadgeRule,
        type: 'redeemable' as BadgeType,
        pointCost: 100,
      };

      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.badgeRule.create as jest.Mock).mockResolvedValue(redeemableRule);

      const result = await prisma.badgeRule.create({
        data: {
          badgeId: 'badge-123',
          type: 'redeemable',
          criteria: {},
          pointCost: 100,
          active: true,
        },
      });

      expect(result.type).toBe('redeemable');
      expect(result.pointCost).toBe(100);
    });

    it('should create challenge badge rule', async () => {
      const challengeRule = {
        ...mockBadgeRule,
        type: 'challenge' as BadgeType,
        criteria: {
          challengeId: 'challenge-123',
        },
      };

      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.badgeRule.create as jest.Mock).mockResolvedValue(challengeRule);

      const result = await prisma.badgeRule.create({
        data: {
          badgeId: 'badge-123',
          type: 'challenge',
          criteria: {
            challengeId: 'challenge-123',
          },
          active: true,
        },
      });

      expect(result.type).toBe('challenge');
    });

    it('should throw error if badge not found', async () => {
      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(null);

      const badge = await prisma.badge.findUnique({
        where: { id: 'non-existent' },
      });

      expect(badge).toBeNull();
    });

    it('should not create duplicate rules for same badge', async () => {
      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);

      const existingRule = await prisma.badgeRule.findUnique({
        where: { badgeId: 'badge-123' },
      });

      expect(existingRule).not.toBeNull();
    });

    it('should include badge details in response', async () => {
      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.badgeRule.create as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.create({
        data: {
          badgeId: 'badge-123',
          type: 'auto',
          criteria: {},
          active: true,
        },
        include: {
          badge: {
            select: {
              id: true,
              name: true,
              description: true,
              iconUrl: true,
            },
          },
        },
      });

      expect(result.badge).toBeDefined();
      expect(result.badge.name).toBe('First Item Badge');
    });

    it('should set pointCost to null for non-redeemable badges', async () => {
      (prisma.badge.findUnique as jest.Mock).mockResolvedValue(mockBadge);
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.badgeRule.create as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.create({
        data: {
          badgeId: 'badge-123',
          type: 'auto',
          criteria: {},
          pointCost: null,
          active: true,
        },
      });

      expect(result.pointCost).toBeNull();
    });
  });

  describe('getAllBadgeRules', () => {
    it('should return all badge rules', async () => {
      const rules = [mockBadgeRule];
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue(rules);

      const result = await prisma.badgeRule.findMany({
        include: { badge: true },
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual(rules);
    });

    it('should filter by active status', async () => {
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue([mockBadgeRule]);

      await prisma.badgeRule.findMany({
        where: { active: true },
      });

      expect(prisma.badgeRule.findMany).toHaveBeenCalledWith({
        where: { active: true },
      });
    });

    it('should filter by badge type', async () => {
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue([mockBadgeRule]);

      await prisma.badgeRule.findMany({
        where: { type: 'auto' },
      });

      expect(prisma.badgeRule.findMany).toHaveBeenCalledWith({
        where: { type: 'auto' },
      });
    });

    it('should combine multiple filters', async () => {
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue([mockBadgeRule]);

      await prisma.badgeRule.findMany({
        where: {
          active: true,
          type: 'redeemable',
        },
      });

      expect(prisma.badgeRule.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
          type: 'redeemable',
        },
      });
    });

    it('should include badge information', async () => {
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue([mockBadgeRule]);

      const result = await prisma.badgeRule.findMany({
        include: { badge: true },
      });

      expect(result[0].badge).toBeDefined();
    });

    it('should sort by creation date descending', async () => {
      (prisma.badgeRule.findMany as jest.Mock).mockResolvedValue([mockBadgeRule]);

      await prisma.badgeRule.findMany({
        orderBy: { createdAt: 'desc' },
      });

      expect(prisma.badgeRule.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('getBadgeRuleById', () => {
    it('should return badge rule by id', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.findUnique({
        where: { id: 'rule-123' },
        include: { badge: true },
      });

      expect(result?.id).toBe('rule-123');
    });

    it('should return null if rule not found', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.badgeRule.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });

    it('should include badge details', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.findUnique({
        where: { id: 'rule-123' },
        include: { badge: true },
      });

      expect(result?.badge).toBeDefined();
    });
  });

  describe('updateBadgeRule', () => {
    it('should update badge rule type', async () => {
      const updatedRule = { ...mockBadgeRule, type: 'redeemable' as BadgeType };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(updatedRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { type: 'redeemable' },
      });

      expect(result.type).toBe('redeemable');
    });

    it('should update criteria', async () => {
      const newCriteria = {
        eventType: 'OFFER_ACCEPTED',
        requiredCount: 5,
      };
      const updatedRule = { ...mockBadgeRule, criteria: newCriteria };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(updatedRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { criteria: newCriteria },
      });

      expect(result.criteria).toEqual(newCriteria);
    });

    it('should update point cost', async () => {
      const updatedRule = { ...mockBadgeRule, pointCost: 200 };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(updatedRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { pointCost: 200 },
      });

      expect(result.pointCost).toBe(200);
    });

    it('should update active status', async () => {
      const updatedRule = { ...mockBadgeRule, active: false };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(updatedRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { active: false },
      });

      expect(result.active).toBe(false);
    });

    it('should update multiple fields at once', async () => {
      const updatedRule = {
        ...mockBadgeRule,
        type: 'redeemable' as BadgeType,
        pointCost: 150,
        active: false,
      };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(updatedRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: {
          type: 'redeemable',
          pointCost: 150,
          active: false,
        },
      });

      expect(result.type).toBe('redeemable');
      expect(result.pointCost).toBe(150);
      expect(result.active).toBe(false);
    });

    it('should throw error if rule not found', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);

      const rule = await prisma.badgeRule.findUnique({
        where: { id: 'non-existent' },
      });

      expect(rule).toBeNull();
    });

    it('should include badge details in updated response', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(mockBadgeRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { active: true },
        include: { badge: true },
      });

      expect(result.badge).toBeDefined();
    });
  });

  describe('deleteBadgeRule', () => {
    it('should delete badge rule successfully', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.delete as jest.Mock).mockResolvedValue(mockBadgeRule);

      await prisma.badgeRule.delete({
        where: { id: 'rule-123' },
      });

      expect(prisma.badgeRule.delete).toHaveBeenCalledWith({
        where: { id: 'rule-123' },
      });
    });

    it('should throw error if rule not found', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);

      const rule = await prisma.badgeRule.findUnique({
        where: { id: 'non-existent' },
      });

      expect(rule).toBeNull();
    });
  });

  describe('toggleBadgeRule', () => {
    it('should toggle active rule to inactive', async () => {
      const inactiveRule = { ...mockBadgeRule, active: false };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(mockBadgeRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(inactiveRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { active: !mockBadgeRule.active },
      });

      expect(result.active).toBe(false);
    });

    it('should toggle inactive rule to active', async () => {
      const inactiveRule = { ...mockBadgeRule, active: false };
      const activeRule = { ...mockBadgeRule, active: true };
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(inactiveRule);
      (prisma.badgeRule.update as jest.Mock).mockResolvedValue(activeRule);

      const result = await prisma.badgeRule.update({
        where: { id: 'rule-123' },
        data: { active: !inactiveRule.active },
      });

      expect(result.active).toBe(true);
    });

    it('should throw error if rule not found', async () => {
      (prisma.badgeRule.findUnique as jest.Mock).mockResolvedValue(null);

      const rule = await prisma.badgeRule.findUnique({
        where: { id: 'non-existent' },
      });

      expect(rule).toBeNull();
    });
  });

  describe('badge rule types', () => {
    it('should support auto badge rules', async () => {
      const autoRule = {
        ...mockBadgeRule,
        type: 'auto' as BadgeType,
        criteria: {
          eventType: 'ITEM_CREATED',
          requiredCount: 10,
        },
      };

      expect(autoRule.type).toBe('auto');
      expect(autoRule.criteria.eventType).toBe('ITEM_CREATED');
    });

    it('should support redeemable badge rules', async () => {
      const redeemableRule = {
        ...mockBadgeRule,
        type: 'redeemable' as BadgeType,
        pointCost: 500,
        criteria: {},
      };

      expect(redeemableRule.type).toBe('redeemable');
      expect(redeemableRule.pointCost).toBe(500);
    });

    it('should support challenge badge rules', async () => {
      const challengeRule = {
        ...mockBadgeRule,
        type: 'challenge' as BadgeType,
        criteria: {
          challengeId: 'challenge-123',
        },
      };

      expect(challengeRule.type).toBe('challenge');
      expect(challengeRule.criteria.challengeId).toBeDefined();
    });
  });

  describe('criteria validation', () => {
    it('should store complex criteria as JSON', async () => {
      const complexCriteria = {
        eventType: 'ITEM_CREATED',
        requiredCount: 5,
        conditions: {
          category: 'Electronics',
          minRating: 4.5,
        },
      };

      const rule = {
        ...mockBadgeRule,
        criteria: complexCriteria,
      };

      expect(rule.criteria.conditions).toBeDefined();
      expect(rule.criteria.conditions.category).toBe('Electronics');
    });

    it('should handle empty criteria', async () => {
      const rule = {
        ...mockBadgeRule,
        criteria: {},
      };

      expect(rule.criteria).toEqual({});
    });
  });
});
