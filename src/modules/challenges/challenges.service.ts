import prisma from '../../config/database.config';
import { PointType } from '@prisma/client';
import {
  NotFoundError,
  ValidationError,
} from '../../common/types/error.types';

/**
 * Challenge Response Interface
 */
export interface IChallengeResponse {
  id: string;
  title: string;
  description: string | null;
  eventType: string;
  targetCount: number;
  rewardPoints: number;
  rewardBadge: {
    id: string;
    name: string;
    iconUrl: string | null;
  } | null;
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  active: boolean;
}

/**
 * Challenge Progress Response Interface
 */
export interface IChallengeProgressResponse {
  challenge: IChallengeResponse;
  currentCount: number;
  completed: boolean;
  completedAt: Date | null;
  percentComplete: number;
}

/**
 * Handle game event and update challenge progress
 * Core event-driven challenge system
 */
export const handleGameEvent = async (
  eventType: string,
  userId: string
): Promise<void> => {
  try {
    // Find active challenges matching this event type
    const now = new Date();
    const challenges = await prisma.challenge.findMany({
      where: {
        eventType,
        active: true,
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });

    // Process each challenge
    for (const challenge of challenges) {
      // Get or create progress record
      let progress = await prisma.challengeProgress.findUnique({
        where: {
          userId_challengeId: {
            userId,
            challengeId: challenge.id,
          },
        },
      });

      // If already completed, skip
      if (progress?.completed) {
        continue;
      }

      // Create or increment progress
      if (!progress) {
        progress = await prisma.challengeProgress.create({
          data: {
            userId,
            challengeId: challenge.id,
            currentCount: 1,
          },
        });
      } else {
        progress = await prisma.challengeProgress.update({
          where: {
            userId_challengeId: {
              userId,
              challengeId: challenge.id,
            },
          },
          data: {
            currentCount: { increment: 1 },
          },
        });
      }

      // Check if challenge is now completed
      if (progress.currentCount >= challenge.targetCount && !progress.completed) {
        // Mark as completed
        await prisma.challengeProgress.update({
          where: {
            userId_challengeId: {
              userId,
              challengeId: challenge.id,
            },
          },
          data: {
            completed: true,
            completedAt: new Date(),
          },
        });

        // Award points
        await prisma.point.create({
          data: {
            userId,
            type: PointType.earned,
            amount: challenge.rewardPoints,
            reason: `Challenge completed: ${challenge.title}`,
            eventType: 'CHALLENGE_COMPLETED',
            metadata: { challengeId: challenge.id },
          },
        });

        // Award badge if specified
        if (challenge.rewardBadgeId) {
          try {
            await prisma.userBadge.create({
              data: {
                userId,
                badgeId: challenge.rewardBadgeId,
              },
            });
          } catch (error) {
            // Badge may already be awarded, skip error
            console.error('Error awarding challenge badge:', error);
          }
        }

        console.log(
          `User ${userId} completed challenge "${challenge.title}" and earned ${challenge.rewardPoints} points`
        );

        // Send notification to user
        try {
          const { sendChallengeCompletedNotification } = await import(
            '../notifications/notifications.service'
          );
          await sendChallengeCompletedNotification(
            userId,
            challenge.title,
            challenge.rewardPoints,
            challenge.id
          );
        } catch (notifError) {
          console.error('Error sending challenge notification:', notifError);
          // Don't throw - notification failure shouldn't stop challenge completion
        }
      }
    }
  } catch (error) {
    console.error('Error handling game event for challenges:', error);
    throw error;
  }
};

/**
 * Get all active challenges
 */
export const getActiveChallenges = async (): Promise<IChallengeResponse[]> => {
  const now = new Date();
  const challenges = await prisma.challenge.findMany({
    where: {
      active: true,
      startDate: { lte: now },
      endDate: { gte: now },
    },
    include: {
      rewardBadge: {
        select: {
          id: true,
          name: true,
          iconUrl: true,
        },
      },
    },
    orderBy: {
      startDate: 'desc',
    },
  });

  return challenges.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    eventType: c.eventType,
    targetCount: c.targetCount,
    rewardPoints: c.rewardPoints,
    rewardBadge: c.rewardBadge,
    weekNumber: c.weekNumber,
    startDate: c.startDate,
    endDate: c.endDate,
    active: c.active,
  }));
};

/**
 * Get user's progress on challenges
 */
export const getMyProgress = async (
  userId: string
): Promise<IChallengeProgressResponse[]> => {
  const activeChallenges = await getActiveChallenges();
  const challengeIds = activeChallenges.map((c) => c.id);

  const progressRecords = await prisma.challengeProgress.findMany({
    where: {
      userId,
      challengeId: { in: challengeIds },
    },
    include: {
      challenge: {
        include: {
          rewardBadge: {
            select: {
              id: true,
              name: true,
              iconUrl: true,
            },
          },
        },
      },
    },
  });

  // Map all active challenges with progress
  const progressMap = new Map(
    progressRecords.map((p) => [p.challengeId, p])
  );

  return activeChallenges.map((challenge) => {
    const progress = progressMap.get(challenge.id);
    const currentCount = progress?.currentCount || 0;
    const percentComplete = Math.min(
      100,
      Math.floor((currentCount / challenge.targetCount) * 100)
    );

    return {
      challenge,
      currentCount,
      completed: progress?.completed || false,
      completedAt: progress?.completedAt || null,
      percentComplete,
    };
  });
};

/**
 * Admin: Create a new challenge
 */
export const createChallenge = async (data: {
  title: string;
  description?: string;
  eventType: string;
  targetCount: number;
  rewardPoints: number;
  rewardBadgeId?: string;
  weekNumber: number;
  startDate: Date;
  endDate: Date;
}): Promise<IChallengeResponse> => {
  // Validate dates
  if (data.startDate >= data.endDate) {
    throw new ValidationError('Start date must be before end date');
  }

  // Validate badge if specified
  if (data.rewardBadgeId) {
    const badge = await prisma.badge.findUnique({
      where: { id: data.rewardBadgeId },
    });
    if (!badge) {
      throw new NotFoundError('Reward badge not found');
    }
  }

  const challenge = await prisma.challenge.create({
    data: {
      title: data.title,
      description: data.description || null,
      eventType: data.eventType,
      targetCount: data.targetCount,
      rewardPoints: data.rewardPoints,
      rewardBadgeId: data.rewardBadgeId || null,
      weekNumber: data.weekNumber,
      startDate: data.startDate,
      endDate: data.endDate,
      active: true,
    },
    include: {
      rewardBadge: {
        select: {
          id: true,
          name: true,
          iconUrl: true,
        },
      },
    },
  });

  return {
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    eventType: challenge.eventType,
    targetCount: challenge.targetCount,
    rewardPoints: challenge.rewardPoints,
    rewardBadge: challenge.rewardBadge,
    weekNumber: challenge.weekNumber,
    startDate: challenge.startDate,
    endDate: challenge.endDate,
    active: challenge.active,
  };
};

/**
 * Admin: Get all challenges (including inactive)
 */
export const getAllChallenges = async (filters?: {
  active?: boolean;
  weekNumber?: number;
}): Promise<IChallengeResponse[]> => {
  const challenges = await prisma.challenge.findMany({
    where: {
      ...(filters?.active !== undefined && { active: filters.active }),
      ...(filters?.weekNumber && { weekNumber: filters.weekNumber }),
    },
    include: {
      rewardBadge: {
        select: {
          id: true,
          name: true,
          iconUrl: true,
        },
      },
    },
    orderBy: {
      startDate: 'desc',
    },
  });

  return challenges.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    eventType: c.eventType,
    targetCount: c.targetCount,
    rewardPoints: c.rewardPoints,
    rewardBadge: c.rewardBadge,
    weekNumber: c.weekNumber,
    startDate: c.startDate,
    endDate: c.endDate,
    active: c.active,
  }));
};

/**
 * Admin: Get challenge by ID
 */
export const getChallengeById = async (
  challengeId: string
): Promise<IChallengeResponse> => {
  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
    include: {
      rewardBadge: {
        select: {
          id: true,
          name: true,
          iconUrl: true,
        },
      },
    },
  });

  if (!challenge) {
    throw new NotFoundError('Challenge not found');
  }

  return {
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    eventType: challenge.eventType,
    targetCount: challenge.targetCount,
    rewardPoints: challenge.rewardPoints,
    rewardBadge: challenge.rewardBadge,
    weekNumber: challenge.weekNumber,
    startDate: challenge.startDate,
    endDate: challenge.endDate,
    active: challenge.active,
  };
};

/**
 * Admin: Update a challenge
 */
export const updateChallenge = async (
  challengeId: string,
  data: {
    title?: string;
    description?: string;
    eventType?: string;
    targetCount?: number;
    rewardPoints?: number;
    rewardBadgeId?: string;
    startDate?: Date;
    endDate?: Date;
    active?: boolean;
  }
): Promise<IChallengeResponse> => {
  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
  });

  if (!challenge) {
    throw new NotFoundError('Challenge not found');
  }

  // Validate dates if both provided
  const newStartDate = data.startDate || challenge.startDate;
  const newEndDate = data.endDate || challenge.endDate;

  if (newStartDate >= newEndDate) {
    throw new ValidationError('Start date must be before end date');
  }

  // Validate badge if specified
  if (data.rewardBadgeId) {
    const badge = await prisma.badge.findUnique({
      where: { id: data.rewardBadgeId },
    });
    if (!badge) {
      throw new NotFoundError('Reward badge not found');
    }
  }

  const updated = await prisma.challenge.update({
    where: { id: challengeId },
    data: {
      ...(data.title && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.eventType && { eventType: data.eventType }),
      ...(data.targetCount && { targetCount: data.targetCount }),
      ...(data.rewardPoints !== undefined && { rewardPoints: data.rewardPoints }),
      ...(data.rewardBadgeId !== undefined && { rewardBadgeId: data.rewardBadgeId }),
      ...(data.startDate && { startDate: data.startDate }),
      ...(data.endDate && { endDate: data.endDate }),
      ...(data.active !== undefined && { active: data.active }),
    },
    include: {
      rewardBadge: {
        select: {
          id: true,
          name: true,
          iconUrl: true,
        },
      },
    },
  });

  return {
    id: updated.id,
    title: updated.title,
    description: updated.description,
    eventType: updated.eventType,
    targetCount: updated.targetCount,
    rewardPoints: updated.rewardPoints,
    rewardBadge: updated.rewardBadge,
    weekNumber: updated.weekNumber,
    startDate: updated.startDate,
    endDate: updated.endDate,
    active: updated.active,
  };
};

/**
 * Admin: Delete a challenge
 */
export const deleteChallenge = async (challengeId: string): Promise<void> => {
  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
  });

  if (!challenge) {
    throw new NotFoundError('Challenge not found');
  }

  // Delete challenge (cascade will remove progress records)
  await prisma.challenge.delete({
    where: { id: challengeId },
  });
};

/**
 * Admin: Get participation stats for a challenge
 */
export const getChallengeStats = async (challengeId: string): Promise<{
  totalParticipants: number;
  completedCount: number;
  completionRate: number;
  averageProgress: number;
}> => {
  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
  });

  if (!challenge) {
    throw new NotFoundError('Challenge not found');
  }

  const progressRecords = await prisma.challengeProgress.findMany({
    where: { challengeId },
  });

  const totalParticipants = progressRecords.length;
  const completedCount = progressRecords.filter((p) => p.completed).length;
  const completionRate =
    totalParticipants > 0 ? (completedCount / totalParticipants) * 100 : 0;

  const totalProgress = progressRecords.reduce(
    (sum, p) => sum + p.currentCount,
    0
  );
  const averageProgress =
    totalParticipants > 0 ? totalProgress / totalParticipants : 0;

  return {
    totalParticipants,
    completedCount,
    completionRate: Math.round(completionRate * 100) / 100,
    averageProgress: Math.round(averageProgress * 100) / 100,
  };
};

/**
 * Admin: Clone a challenge for next week
 */
export const cloneChallenge = async (
  challengeId: string,
  weekNumber: number,
  startDate: Date,
  endDate: Date
): Promise<IChallengeResponse> => {
  const original = await prisma.challenge.findUnique({
    where: { id: challengeId },
  });

  if (!original) {
    throw new NotFoundError('Challenge not found');
  }

  return createChallenge({
    title: original.title,
    ...(original.description && { description: original.description }),
    eventType: original.eventType,
    targetCount: original.targetCount,
    rewardPoints: original.rewardPoints,
    ...(original.rewardBadgeId && { rewardBadgeId: original.rewardBadgeId }),
    weekNumber,
    startDate,
    endDate,
  });
};
