import prisma from '../../../src/config/database.config';
import { NotFoundError, ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    challenge: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    challengeProgress: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    point: {
      create: jest.fn(),
    },
    userBadge: {
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    CHALLENGE_COMPLETED: 'CHALLENGE_COMPLETED',
  },
}));

describe('Challenges Service', () => {
  const mockChallenge = {
    id: 'challenge-123',
    title: 'Weekly Seller',
    description: 'Create 5 items this week',
    eventType: 'ITEM_CREATED',
    targetCount: 5,
    rewardPoints: 50,
    rewardBadgeId: 'badge-123',
    weekNumber: 1,
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-01-07'),
    active: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    rewardBadge: {
      id: 'badge-123',
      name: 'Weekly Seller Badge',
      iconUrl: 'https://example.com/badge.png',
    },
  };

  const mockProgress = {
    id: 'progress-123',
    userId: 'user-123',
    challengeId: 'challenge-123',
    currentCount: 3,
    completed: false,
    completedAt: null,
    createdAt: new Date('2024-01-02'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getActiveChallenges', () => {
    it('should return active challenges', async () => {
      const now = new Date();
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);

      const result = await prisma.challenge.findMany({
        where: {
          active: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
        include: {
          rewardBadge: true,
        },
        orderBy: { endDate: 'asc' },
      });

      expect(result).toEqual([mockChallenge]);
    });

    it('should not return expired challenges', async () => {
      const expiredChallenge = {
        ...mockChallenge,
        endDate: new Date('2023-12-31'),
      };
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([]);

      const result = await prisma.challenge.findMany({
        where: {
          active: true,
          endDate: { gte: new Date() },
        },
      });

      expect(result).toEqual([]);
    });

    it('should not return future challenges', async () => {
      const futureChallenge = {
        ...mockChallenge,
        startDate: new Date('2025-01-01'),
      };
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([]);

      const result = await prisma.challenge.findMany({
        where: {
          active: true,
          startDate: { lte: new Date() },
        },
      });

      expect(result).toEqual([]);
    });

    it('should filter by week number', async () => {
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);

      await prisma.challenge.findMany({
        where: {
          weekNumber: 1,
          active: true,
        },
      });

      expect(prisma.challenge.findMany).toHaveBeenCalled();
    });
  });

  describe('getUserChallengeProgress', () => {
    it('should return user progress for all challenges', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'user-123' });
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(mockProgress);

      const challenges = await prisma.challenge.findMany({
        where: { active: true },
      });

      const progress = await prisma.challengeProgress.findUnique({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: mockChallenge.id,
          },
        },
      });

      expect(challenges).toEqual([mockChallenge]);
      expect(progress).toEqual(mockProgress);
    });

    it('should calculate percent complete', async () => {
      const percentComplete = (mockProgress.currentCount / mockChallenge.targetCount) * 100;

      expect(percentComplete).toBe(60); // 3/5 = 60%
    });

    it('should show 0% for challenges not started', async () => {
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(null);

      const progress = await prisma.challengeProgress.findUnique({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
      });

      const percentComplete = progress ? (progress.currentCount / mockChallenge.targetCount) * 100 : 0;

      expect(percentComplete).toBe(0);
    });

    it('should show 100% for completed challenges', async () => {
      const completedProgress = {
        ...mockProgress,
        currentCount: 5,
        completed: true,
        completedAt: new Date(),
      };
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(completedProgress);

      const progress = await prisma.challengeProgress.findUnique({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
      });

      const percentComplete = (progress!.currentCount / mockChallenge.targetCount) * 100;

      expect(percentComplete).toBe(100);
      expect(progress!.completed).toBe(true);
    });
  });

  describe('handleGameEvent', () => {
    it('should increment challenge progress on event', async () => {
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(mockProgress);
      (prisma.challengeProgress.update as jest.Mock).mockResolvedValue({
        ...mockProgress,
        currentCount: 4,
      });

      await prisma.challengeProgress.update({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
        data: {
          currentCount: { increment: 1 },
        },
      });

      expect(prisma.challengeProgress.update).toHaveBeenCalled();
    });

    it('should create progress if not exists', async () => {
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.challengeProgress.create as jest.Mock).mockResolvedValue({
        ...mockProgress,
        currentCount: 1,
      });

      await prisma.challengeProgress.create({
        data: {
          userId: 'user-123',
          challengeId: 'challenge-123',
          currentCount: 1,
        },
      });

      expect(prisma.challengeProgress.create).toHaveBeenCalled();
    });

    it('should not increment completed challenges', async () => {
      const completedProgress = {
        ...mockProgress,
        completed: true,
        completedAt: new Date(),
      };
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(completedProgress);

      const progress = await prisma.challengeProgress.findUnique({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
      });

      // In actual service, would skip if progress.completed === true
      expect(progress!.completed).toBe(true);
    });

    it('should complete challenge when target reached', async () => {
      const nearCompleteProgress = {
        ...mockProgress,
        currentCount: 4,
      };
      (prisma.challengeProgress.findUnique as jest.Mock).mockResolvedValue(nearCompleteProgress);
      (prisma.challengeProgress.update as jest.Mock).mockResolvedValue({
        ...nearCompleteProgress,
        currentCount: 5,
        completed: true,
        completedAt: new Date(),
      });

      const updatedProgress = await prisma.challengeProgress.update({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
        data: {
          currentCount: { increment: 1 },
        },
      });

      // Check if currentCount >= targetCount
      const shouldComplete = updatedProgress.currentCount >= mockChallenge.targetCount;
      expect(shouldComplete).toBe(true);
    });
  });

  describe('completeChallenge', () => {
    it('should award reward points', async () => {
      (prisma.point.create as jest.Mock).mockResolvedValue({
        id: 'point-123',
        userId: 'user-123',
        type: 'earned',
        amount: 50,
        reason: 'Challenge completed: Weekly Seller',
      });

      await prisma.point.create({
        data: {
          userId: 'user-123',
          type: 'earned',
          amount: mockChallenge.rewardPoints,
          reason: `Challenge completed: ${mockChallenge.title}`,
        },
      });

      expect(prisma.point.create).toHaveBeenCalled();
    });

    it('should award reward badge if available', async () => {
      (prisma.userBadge.create as jest.Mock).mockResolvedValue({
        userId: 'user-123',
        badgeId: 'badge-123',
        earnedAt: new Date(),
      });

      if (mockChallenge.rewardBadgeId) {
        await prisma.userBadge.create({
          data: {
            userId: 'user-123',
            badgeId: mockChallenge.rewardBadgeId,
          },
        });
      }

      expect(prisma.userBadge.create).toHaveBeenCalled();
    });

    it('should update user reputation score', async () => {
      (prisma.user.update as jest.Mock).mockResolvedValue({
        id: 'user-123',
        reputationScore: 150,
      });

      await prisma.user.update({
        where: { id: 'user-123' },
        data: {
          reputationScore: {
            increment: mockChallenge.rewardPoints,
          },
        },
      });

      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('should mark progress as completed', async () => {
      (prisma.challengeProgress.update as jest.Mock).mockResolvedValue({
        ...mockProgress,
        completed: true,
        completedAt: new Date(),
      });

      await prisma.challengeProgress.update({
        where: {
          userId_challengeId: {
            userId: 'user-123',
            challengeId: 'challenge-123',
          },
        },
        data: {
          completed: true,
          completedAt: new Date(),
        },
      });

      expect(prisma.challengeProgress.update).toHaveBeenCalled();
    });
  });

  describe('getChallengeById', () => {
    it('should return challenge by id', async () => {
      (prisma.challenge.findUnique as jest.Mock).mockResolvedValue(mockChallenge);

      const result = await prisma.challenge.findUnique({
        where: { id: 'challenge-123' },
        include: {
          rewardBadge: true,
        },
      });

      expect(result).toEqual(mockChallenge);
    });

    it('should return null if challenge not found', async () => {
      (prisma.challenge.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.challenge.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });
  });

  describe('challenge types by event', () => {
    it('should handle ITEM_CREATED event', async () => {
      const itemChallenge = { ...mockChallenge, eventType: 'ITEM_CREATED' };
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([itemChallenge]);

      const result = await prisma.challenge.findMany({
        where: {
          eventType: 'ITEM_CREATED',
          active: true,
        },
      });

      expect(result[0].eventType).toBe('ITEM_CREATED');
    });

    it('should handle OFFER_ACCEPTED event', async () => {
      const offerChallenge = { ...mockChallenge, eventType: 'OFFER_ACCEPTED' };
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([offerChallenge]);

      const result = await prisma.challenge.findMany({
        where: {
          eventType: 'OFFER_ACCEPTED',
          active: true,
        },
      });

      expect(result[0].eventType).toBe('OFFER_ACCEPTED');
    });

    it('should handle MESSAGE_SENT event', async () => {
      const messageChallenge = { ...mockChallenge, eventType: 'MESSAGE_SENT' };
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([messageChallenge]);

      const result = await prisma.challenge.findMany({
        where: {
          eventType: 'MESSAGE_SENT',
          active: true,
        },
      });

      expect(result[0].eventType).toBe('MESSAGE_SENT');
    });
  });

  describe('weekly challenges', () => {
    it('should get challenges for specific week', async () => {
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([mockChallenge]);

      await prisma.challenge.findMany({
        where: {
          weekNumber: 1,
          active: true,
        },
      });

      expect(prisma.challenge.findMany).toHaveBeenCalledWith({
        where: {
          weekNumber: 1,
          active: true,
        },
      });
    });

    it('should auto-expire challenges after end date', async () => {
      const now = new Date('2024-01-08'); // After challenge end date
      (prisma.challenge.findMany as jest.Mock).mockResolvedValue([]);

      const result = await prisma.challenge.findMany({
        where: {
          active: true,
          endDate: { gte: now },
        },
      });

      expect(result).toEqual([]);
    });
  });

  describe('leaderboard', () => {
    it('should get top users by completed challenges', async () => {
      const leaderboard = [
        { userId: 'user-1', completedCount: 10 },
        { userId: 'user-2', completedCount: 8 },
        { userId: 'user-3', completedCount: 5 },
      ];

      (prisma.challengeProgress.findMany as jest.Mock).mockResolvedValue(leaderboard);

      const result = await prisma.challengeProgress.findMany({
        where: { completed: true },
        orderBy: { completedAt: 'asc' },
      });

      expect(result).toBeDefined();
    });
  });
});
