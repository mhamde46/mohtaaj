import { Prisma, ItemStatus } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../../common/types/error.types';

// Badge Response Interface
export interface IBadgeResponse {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
}

// User Badge Response Interface
export interface IUserBadgeResponse {
  badge: IBadgeResponse;
  earnedAt: Date;
}

/**
 * DEPRECATED: Old badge criteria types
 * Now using flexible JSON-based criteria in BadgeRule table
 * See getUserStats() and checkCriteriaMatch() for new implementation
 */

// Sanitize Badge Response
const sanitizeBadge = (badge: any): IBadgeResponse => {
  return {
    id: badge.id,
    name: badge.name,
    description: badge.description,
    iconUrl: badge.iconUrl,
  };
};

// Sanitize User Badge Response
const sanitizeUserBadge = (userBadge: any): IUserBadgeResponse => {
  return {
    badge: sanitizeBadge(userBadge.badge),
    earnedAt: userBadge.earnedAt,
  };
};

/**
 * Get all available badges
 */
export const getAllBadges = async (): Promise<IBadgeResponse[]> => {
  const badges = await prisma.badge.findMany({
    orderBy: { name: 'asc' },
  });

  return badges.map(sanitizeBadge);
};

/**
 * Get badges earned by a specific user
 */
export const getUserBadges = async (
  userId: string
): Promise<IUserBadgeResponse[]> => {
  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const userBadges = await prisma.userBadge.findMany({
    where: { userId },
    include: {
      badge: true,
    },
    orderBy: { earnedAt: 'desc' },
  });

  return userBadges.map(sanitizeUserBadge);
};

/**
 * Get badges for a specific user by ID (for public/user access)
 */
export const getUserBadgesById = async (
  userId: string
): Promise<IUserBadgeResponse[]> => {
  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const userBadges = await prisma.userBadge.findMany({
    where: { userId },
    include: {
      badge: true,
    },
    orderBy: { earnedAt: 'desc' },
  });

  return userBadges.map(sanitizeUserBadge);
};

/**
 * Admin: Get all users with their badges
 */
export const getAllUsersWithBadges = async (): Promise<
  Array<{
    userId: string;
    userName: string;
    userEmail: string;
    badges: IUserBadgeResponse[];
    badgeCount: number;
  }>
> => {
  // Get all users who have at least one badge
  const usersWithBadges = await prisma.user.findMany({
    where: {
      userBadges: {
        some: {},
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      userBadges: {
        include: {
          badge: true,
        },
        orderBy: {
          earnedAt: 'desc',
        },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  return usersWithBadges.map((user) => ({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    badges: user.userBadges.map(sanitizeUserBadge),
    badgeCount: user.userBadges.length,
  }));
};

/**
 * Award a badge to a user
 */
export const awardBadge = async (
  userId: string,
  badgeId: string
): Promise<IUserBadgeResponse> => {
  // Check if user already has this badge
  const existingUserBadge = await prisma.userBadge.findUnique({
    where: {
      userId_badgeId: {
        userId,
        badgeId,
      },
    },
  });

  if (existingUserBadge) {
    throw new ConflictError('User already has this badge');
  }

  // Award the badge
  const userBadge = await prisma.userBadge.create({
    data: {
      userId,
      badgeId,
    },
    include: {
      badge: true,
    },
  });

  return sanitizeUserBadge(userBadge);
};

/**
 * Admin: Create a new badge
 */
export const createBadge = async (data: {
  name: string;
  description?: string | null | undefined;
  iconUrl?: string | null | undefined;
}): Promise<IBadgeResponse> => {
  // Check if badge with same name already exists
  const existingBadge = await prisma.badge.findFirst({
    where: { name: data.name },
  });

  if (existingBadge) {
    throw new ConflictError('A badge with this name already exists');
  }

  const badge = await prisma.badge.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      iconUrl: data.iconUrl ?? null,
    },
  });

  return sanitizeBadge(badge);
};

/**
 * Admin: Update an existing badge
 */
export const updateBadge = async (
  badgeId: string,
  data: {
    name?: string | undefined;
    description?: string | null | undefined;
    iconUrl?: string | null | undefined;
  }
): Promise<IBadgeResponse> => {
  // Check if badge exists
  const existingBadge = await prisma.badge.findUnique({
    where: { id: badgeId },
  });

  if (!existingBadge) {
    throw new NotFoundError('Badge not found');
  }

  // If updating name, check for duplicates
  if (data.name && data.name !== existingBadge.name) {
    const duplicateBadge = await prisma.badge.findFirst({
      where: { name: data.name },
    });

    if (duplicateBadge) {
      throw new ConflictError('A badge with this name already exists');
    }
  }

  const updatedBadge = await prisma.badge.update({
    where: { id: badgeId },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.iconUrl !== undefined && { iconUrl: data.iconUrl }),
    },
  });

  return sanitizeBadge(updatedBadge);
};

/**
 * Admin: Delete a badge
 */
export const deleteBadge = async (badgeId: string): Promise<void> => {
  // Check if badge exists
  const existingBadge = await prisma.badge.findUnique({
    where: { id: badgeId },
  });

  if (!existingBadge) {
    throw new NotFoundError('Badge not found');
  }

  // Delete badge (cascade will remove user_badges automatically)
  await prisma.badge.delete({
    where: { id: badgeId },
  });
};

/**
 * Admin: Get single badge by ID
 */
export const getBadgeById = async (badgeId: string): Promise<IBadgeResponse> => {
  const badge = await prisma.badge.findUnique({
    where: { id: badgeId },
  });

  if (!badge) {
    throw new NotFoundError('Badge not found');
  }

  return sanitizeBadge(badge);
};

/**
 * NEW: Get user stats for badge criteria evaluation
 * Replaces hardcoded criteria checks with dynamic stats collection
 */
export const getUserStats = async (userId: string): Promise<any> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return null;
  }

  // Count various user activities
  const [itemsPosted, itemsClosed, offersAccepted, ratingsReceived] =
    await Promise.all([
      prisma.item.count({
        where: { ownerId: userId },
      }),
      prisma.item.count({
        where: { ownerId: userId, status: ItemStatus.closed },
      }),
      prisma.offer.count({
        where: {
          OR: [{ fromUserId: userId }, { toUserId: userId }],
          status: 'accepted',
        },
      }),
      prisma.rating.count({
        where: { toUserId: userId },
      }),
    ]);

  return {
    userId: user.id,
    emailVerified: user.emailVerifiedAt !== null,
    itemsPosted,
    itemsClosed,
    offersAccepted,
    ratingsReceived,
    ratingAvg: user.ratingAvg.toNumber(),
    accountAge: Math.floor(
      (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    ),
    city: user.city,
    country: user.country,
  };
};

/**
 * NEW: Check if criteria object matches user stats
 * Simple evaluation: ALL conditions must be true (AND logic)
 */
export const checkCriteriaMatch = (
  criteria: any,
  stats: any
): boolean => {
  if (!criteria || !stats) {
    return false;
  }

  // Check each criterion
  for (const [key, value] of Object.entries(criteria)) {
    const statValue = stats[key];

    // Handle boolean criteria
    if (typeof value === 'boolean') {
      if (statValue !== value) {
        return false;
      }
    }
    // Handle numeric criteria (>= comparison)
    else if (typeof value === 'number') {
      if (statValue === undefined || statValue < value) {
        return false;
      }
    }
    // Handle string criteria (exact match)
    else if (typeof value === 'string') {
      if (statValue !== value) {
        return false;
      }
    }
  }

  return true;
};

/**
 * NEW: Handle game event and check/award badges
 * Event-driven badge system
 */
export const handleGameEvent = async (userId: string): Promise<void> => {
  try {
    // Get all active badge rules (auto type only)
    const badgeRules = await prisma.badgeRule.findMany({
      where: {
        type: 'auto',
        active: true,
      },
      include: {
        badge: true,
      },
    });

    // Get user stats
    const stats = await getUserStats(userId);
    if (!stats) {
      return;
    }

    // Get user's existing badges
    const existingBadges = await prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    });
    const existingBadgeIds = new Set(existingBadges.map((ub) => ub.badgeId));

    // Check each badge rule
    for (const rule of badgeRules) {
      // Skip if user already has this badge
      if (existingBadgeIds.has(rule.badgeId)) {
        continue;
      }

      // Check if user meets criteria
      const meetsRequirements = checkCriteriaMatch(rule.criteria, stats);

      if (meetsRequirements) {
        try {
          // Award the badge
          await prisma.userBadge.create({
            data: {
              userId,
              badgeId: rule.badgeId,
            },
          });

          console.log(
            `Awarded badge "${rule.badge.name}" to user ${userId}`
          );

          // Send notification to user about badge earned
          try {
            const { sendBadgeEarnedNotification } = await import(
              '../notifications/notifications.service'
            );
            await sendBadgeEarnedNotification(
              userId,
              rule.badge.name,
              rule.badge.description || '',
              rule.badgeId
            );
          } catch (notifError) {
            console.error('Error sending badge notification:', notifError);
            // Don't throw - notification failure shouldn't stop badge award
          }
        } catch (error) {
          // Skip if badge was already awarded (race condition)
          console.error(`Error awarding badge to user ${userId}:`, error);
        }
      }
    }
  } catch (error) {
    console.error('Error handling game event for badges:', error);
    throw error;
  }
};
