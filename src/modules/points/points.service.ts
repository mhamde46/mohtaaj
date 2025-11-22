import prisma from '../../config/database.config';
import { PointType, ItemStatus } from '@prisma/client';
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from '../../common/types/error.types';
import { GetHistoryQuery, RedeemPointsInput } from './points.validators';

interface IPointRecord {
  id: string;
  userId: string;
  type: PointType;
  amount: number;
  reason: string;
  createdAt: Date;
}

interface IPaginatedPointsResponse {
  points: IPointRecord[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Add points to a user's account
 */
export const addPoints = async (
  userId: string,
  type: PointType,
  amount: number,
  reason: string
): Promise<IPointRecord> => {
  // Validate user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Create points record
  const pointRecord = await prisma.point.create({
    data: {
      userId,
      type,
      amount,
      reason,
    },
  });

  return pointRecord;
};

/**
 * Deduct points from a user's account
 */
export const deductPoints = async (
  userId: string,
  amount: number,
  reason: string
): Promise<IPointRecord> => {
  // Check if user has sufficient balance
  const balance = await getBalance(userId);

  if (balance < amount) {
    throw new ValidationError(
      `Insufficient points. You have ${balance} points but need ${amount} points.`
    );
  }

  // Create points record with negative amount
  const pointRecord = await prisma.point.create({
    data: {
      userId,
      type: PointType.spent,
      amount: -amount, // Negative amount for deduction
      reason,
    },
  });

  return pointRecord;
};

/**
 * Get user's current points balance
 */
export const getBalance = async (userId: string): Promise<number> => {
  // Validate user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Sum all points for the user
  const result = await prisma.point.aggregate({
    where: { userId },
    _sum: {
      amount: true,
    },
  });

  return result._sum.amount || 0;
};

/**
 * Get user's points transaction history
 */
export const getHistory = async (
  userId: string,
  query: GetHistoryQuery
): Promise<IPaginatedPointsResponse> => {
  const { page, limit, type } = query;
  

  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {
    userId,
    ...(type && { type }),
  };

  // Fetch points and total count
  const [points, total] = await Promise.all([
    prisma.point.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    }),
    prisma.point.count({ where }),
  ]);

  return {
    points,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Redeem points for benefits
 * Now uses admin-configurable BadgeRule table for redeemable badges
 */
export const redeemPoints = async (
  userId: string,
  data: RedeemPointsInput
): Promise<{
  success: boolean;
  message: string;
  pointsDeducted: number;
  newBalance: number;
}> => {
  const { redemptionType, itemId, badgeId } = data;

  let cost = 0;
  let reason = '';

  // Handle different redemption types
  switch (redemptionType) {
    case 'feature_item':
      // TODO: Create a PointRule or separate RedemptionRule table for feature_item cost
      // For now, use a default cost
      cost = 50;

      if (!itemId) {
        throw new ValidationError('Item ID is required for featuring an item');
      }

      // Validate item exists and belongs to user
      const item = await prisma.item.findUnique({
        where: { id: itemId },
      });

      if (!item) {
        throw new NotFoundError('Item not found');
      }

      if (item.ownerId !== userId) {
        throw new ForbiddenError('You can only feature your own items');
      }

      if (item.status !== ItemStatus.active) {
        throw new ValidationError('Only active items can be featured');
      }

      if (item.isFeatured) {
        throw new ValidationError('Item is already featured');
      }

      // Feature the item
      await prisma.item.update({
        where: { id: itemId },
        data: { isFeatured: true },
      });

      reason = `Featured item: ${item.title}`;
      break;

    case 'unlock_badge':
      if (!badgeId) {
        throw new ValidationError('Badge ID is required for unlocking a badge');
      }

      // Get badge and badge rule
      const [badge, badgeRule] = await Promise.all([
        prisma.badge.findUnique({
          where: { id: badgeId },
        }),
        prisma.badgeRule.findUnique({
          where: { badgeId },
        }),
      ]);

      if (!badge) {
        throw new NotFoundError('Badge not found');
      }

      if (!badgeRule) {
        throw new NotFoundError('Badge rule not found');
      }

      if (badgeRule.type !== 'redeemable') {
        throw new ValidationError('This badge cannot be redeemed with points');
      }

      if (!badgeRule.active) {
        throw new ValidationError('This badge is not currently available');
      }

      if (!badgeRule.pointCost) {
        throw new ValidationError('Point cost not configured for this badge');
      }

      cost = badgeRule.pointCost;

      // Check if user already has this badge
      const existingBadge = await prisma.userBadge.findUnique({
        where: {
          userId_badgeId: {
            userId,
            badgeId,
          },
        },
      });

      if (existingBadge) {
        throw new ValidationError('You already have this badge');
      }

      // Award the badge
      await prisma.userBadge.create({
        data: {
          userId,
          badgeId,
        },
      });

      reason = `Unlocked badge: ${badge.name}`;
      break;

    default:
      throw new ValidationError('Invalid redemption type');
  }

  // Check if user has sufficient balance
  const balance = await getBalance(userId);

  if (balance < cost) {
    throw new ValidationError(
      `Insufficient points. You have ${balance} points but need ${cost} points.`
    );
  }

  // Deduct points
  await deductPoints(userId, cost, reason);

  // Get new balance
  const newBalance = await getBalance(userId);

  return {
    success: true,
    message: `Successfully redeemed ${cost} points. ${reason}`,
    pointsDeducted: cost,
    newBalance,
  };
};

/**
 * DEPRECATED: This function is replaced by the event-driven handleGameEvent()
 * Points are now awarded automatically based on admin-configured PointRule table
 * @deprecated Use handleGameEvent() instead
 */

/**
 * Get leaderboard (top users by points)
 */
export const getLeaderboard = async (
  limit: number = 10
): Promise<
  Array<{
    userId: string;
    userName: string;
    userAvatar: string | null;
    totalPoints: number;
  }>
> => {
  // Get all users with their total points
  const leaderboard = await prisma.$queryRaw<
    Array<{
      user_id: string;
      user_name: string;
      user_avatar: string | null;
      total_points: bigint;
    }>
  >`
    SELECT
      u.id as user_id,
      u.name as user_name,
      u.avatar_url as user_avatar,
      COALESCE(SUM(p.amount), 0) as total_points
    FROM users u
    LEFT JOIN points p ON u.id = p.user_id
    GROUP BY u.id, u.name, u.avatar_url
    ORDER BY total_points DESC
    LIMIT ${limit}
  `;

  return leaderboard.map((entry) => ({
    userId: entry.user_id,
    userName: entry.user_name,
    userAvatar: entry.user_avatar,
    totalPoints: Number(entry.total_points),
  }));
};

/**
 * Handle game event and award points based on rules
 * This is the core event-driven points system
 */
export const handleGameEvent = async (
  eventType: string,
  userId: string,
  metadata?: any
): Promise<void> => {
  try {
    // Find all active point rules for this event type
    const rules = await prisma.pointRule.findMany({
      where: {
        eventType,
        active: true,
      },
    });

    // Process each matching rule
    for (const rule of rules) {
      // Check daily limit if specified
      if (rule.maxPerDay !== null) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayCount = await prisma.point.count({
          where: {
            userId,
            ruleId: rule.id,
            createdAt: {
              gte: today,
            },
          },
        });

        if (todayCount >= rule.maxPerDay) {
          console.log(
            `User ${userId} reached daily limit for rule ${rule.name}`
          );
          continue; // Skip this rule
        }
      }

      // Award points
      await prisma.point.create({
        data: {
          userId,
          type: PointType.earned,
          amount: rule.points,
          reason: rule.name,
          eventType,
          ruleId: rule.id,
          metadata,
        },
      });

      console.log(
        `Awarded ${rule.points} points to user ${userId} for ${rule.name}`
      );

      // Send notification to user about points earned (only for significant points)
      if (rule.points >= 10) {
        try {
          const { sendPointsEarnedNotification } = await import(
            '../notifications/notifications.service'
          );
          await sendPointsEarnedNotification(
            userId,
            rule.points,
            rule.name,
            eventType
          );
        } catch (notifError) {
          console.error('Error sending points notification:', notifError);
          // Don't throw - notification failure shouldn't stop point award
        }
      }
    }
  } catch (error) {
    console.error('Error handling game event for points:', error);
    throw error;
  }
};

/**
 * Count points earned today for a specific rule
 * Helper function to check daily limits
 */
export const countTodayForRule = async (
  userId: string,
  ruleId: string
): Promise<number> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return await prisma.point.count({
    where: {
      userId,
      ruleId,
      createdAt: {
        gte: today,
      },
    },
  });
};
