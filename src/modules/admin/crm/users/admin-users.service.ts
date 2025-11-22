import prisma from '../../../../config/database.config';
import { UserRole } from '@prisma/client';

/**
 * Get all users with pagination and filters
 */
export const getAllUsers = async (options: {
  page?: number;
  limit?: number;
  role?: UserRole;
  isVerified?: boolean;
  search?: string;
  city?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const {
    page = 1,
    limit = 20,
    role,
    isVerified,
    search,
    city,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = options;

  const skip = (page - 1) * limit;
  const where: any = {};

  if (role) where.role = role;
  if (typeof isVerified === 'boolean') where.isVerified = isVerified;
  if (city) where.city = { contains: city, mode: 'insensitive' };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        city: true,
        country: true,
        avatarUrl: true,
        role: true,
        isVerified: true,
        reputationScore: true,
        ratingAvg: true,
        lastActive: true,
        createdAt: true,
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
          select: {
            id: true,
            reason: true,
            startDate: true,
            endDate: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  // Convert ratingAvg from Decimal to number
  const transformedUsers = users.map(user => ({
    ...user,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
  }));

  return {
    users: transformedUsers,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get user details by ID (admin view with full information)
 */
export const getUserDetailsById = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      city: true,
      country: true,
      avatarUrl: true,
      role: true,
      isVerified: true,
      reputationScore: true,
      ratingAvg: true,
      lastActive: true,
      createdAt: true,
      emailVerifiedAt: true,
      passwordChangedAt: true,
      _count: {
        select: {
          items: true,
          offersFrom: true,
          offersTo: true,
          chatsBuyer: true,
          chatsSeller: true,
          reportsCreated: true,
          ratingsGiven: true,
          ratingsReceived: true,
          points: true,
          userBadges: true,
        },
      },
      points: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          type: true,
          amount: true,
          reason: true,
          createdAt: true,
        },
      },
      userBadges: {
        select: {
          badge: {
            select: {
              id: true,
              name: true,
              description: true,
              iconUrl: true,
            },
          },
          earnedAt: true,
        },
      },
      suspensionsReceived: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          reason: true,
          startDate: true,
          endDate: true,
          active: true,
          createdAt: true,
          admin: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Calculate total points balance
  const pointsBalance = await prisma.point.aggregate({
    where: { userId },
    _sum: { amount: true },
  });

  return {
    ...user,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
    pointsBalance: pointsBalance._sum.amount || 0,
  };
};

/**
 * Suspend a user
 */
export const suspendUser = async (
  userId: string,
  adminId: string,
  reason: string,
  duration?: number // Duration in days, undefined for permanent
) => {
  // Check if user is already suspended
  const existingSuspension = await prisma.userSuspension.findFirst({
    where: {
      userId,
      active: true,
    },
  });

  if (existingSuspension) {
    throw new Error('User is already suspended');
  }

  // Calculate end date if duration provided
  let endDate: Date | null = null;
  if (duration) {
    endDate = new Date();
    endDate.setDate(endDate.getDate() + duration);
  }

  // Create suspension
  const suspension = await prisma.userSuspension.create({
    data: {
      userId,
      adminId,
      reason,
      endDate,
      active: true,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      admin: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return suspension;
};

/**
 * Unsuspend a user
 */
export const unsuspendUser = async (userId: string) => {
  // Find active suspension
  const activeSuspension = await prisma.userSuspension.findFirst({
    where: {
      userId,
      active: true,
    },
  });

  if (!activeSuspension) {
    throw new Error('User is not suspended');
  }

  // Deactivate suspension
  await prisma.userSuspension.update({
    where: { id: activeSuspension.id },
    data: { active: false },
  });

  return { message: 'User unsuspended successfully' };
};

/**
 * Update user role
 */
export const updateUserRole = async (userId: string, role: UserRole) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  return user;
};

/**
 * Delete a user (admin action)
 */
export const deleteUser = async (userId: string) => {
  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Prevent deleting admin users
  if (user.role === 'admin') {
    throw new Error('Cannot delete admin users');
  }

  // Delete user (cascade will handle related records)
  await prisma.user.delete({
    where: { id: userId },
  });

  return { message: 'User deleted successfully' };
};

/**
 * Get user activity timeline
 */
export const getUserActivityTimeline = async (userId: string, limit: number = 50) => {
  const [items, offers, reports, points] = await Promise.all([
    prisma.item.findMany({
      where: { ownerId: userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.offer.findMany({
      where: { fromUserId: userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        createdAt: true,
        item: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
    prisma.report.findMany({
      where: { reporterId: userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        targetType: true,
        reason: true,
        resolved: true,
        createdAt: true,
      },
    }),
    prisma.point.findMany({
      where: { userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        type: true,
        amount: true,
        reason: true,
        createdAt: true,
      },
    }),
  ]);

  // Combine and sort all activities by createdAt
  const timeline = [
    ...items.map((item) => ({ type: 'item', data: item, createdAt: item.createdAt })),
    ...offers.map((offer) => ({ type: 'offer', data: offer, createdAt: offer.createdAt })),
    ...reports.map((report) => ({ type: 'report', data: report, createdAt: report.createdAt })),
    ...points.map((point) => ({ type: 'point', data: point, createdAt: point.createdAt })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return timeline.slice(0, limit);
};
