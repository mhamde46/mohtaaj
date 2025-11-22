import prisma from '../../../../config/database.config';

/**
 * Get dashboard statistics
 */
export const getDashboardStats = async () => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [
    // User stats
    totalUsers,
    activeUsers,
    newUsersLast30Days,
    newUsersLast7Days,
    verifiedUsers,
    adminUsers,

    // Item stats
    totalItems,
    activeItems,
    newItemsLast30Days,
    newItemsLast7Days,
    featuredItems,
    reportedItems,

    // Offer stats
    totalOffers,
    pendingOffers,
    acceptedOffers,
    rejectedOffers,

    // Report stats
    totalReports,
    unresolvedReports,
    newReportsLast7Days,

    // Chat stats
    totalChats,
    totalMessages,

    // Gamification stats
    totalPointsAwarded,
    totalBadgesEarned,
    activeChallenges,
  ] = await Promise.all([
    // Users
    prisma.user.count(),
    prisma.user.count({ where: { lastActive: { gte: thirtyDaysAgo } } }),
    prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.user.count({ where: { isVerified: true } }),
    prisma.user.count({ where: { role: 'admin' } }),

    // Items
    prisma.item.count(),
    prisma.item.count({ where: { status: 'active' } }),
    prisma.item.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.item.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.item.count({ where: { isFeatured: true } }),
    prisma.item.count({ where: { status: 'reported' } }),

    // Offers
    prisma.offer.count(),
    prisma.offer.count({ where: { status: 'pending' } }),
    prisma.offer.count({ where: { status: 'accepted' } }),
    prisma.offer.count({ where: { status: 'rejected' } }),

    // Reports
    prisma.report.count(),
    prisma.report.count({ where: { resolved: false } }),
    prisma.report.count({ where: { createdAt: { gte: sevenDaysAgo } } }),

    // Chats
    prisma.chat.count(),
    prisma.message.count(),

    // Gamification
    prisma.point.aggregate({ _sum: { amount: true } }),
    prisma.userBadge.count(),
    prisma.challenge.count({ where: { active: true } }),
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      newLast30Days: newUsersLast30Days,
      newLast7Days: newUsersLast7Days,
      verified: verifiedUsers,
      admins: adminUsers,
    },
    items: {
      total: totalItems,
      active: activeItems,
      newLast30Days: newItemsLast30Days,
      newLast7Days: newItemsLast7Days,
      featured: featuredItems,
      reported: reportedItems,
    },
    offers: {
      total: totalOffers,
      pending: pendingOffers,
      accepted: acceptedOffers,
      rejected: rejectedOffers,
      acceptanceRate: totalOffers > 0 ? ((acceptedOffers / totalOffers) * 100).toFixed(2) : '0',
    },
    reports: {
      total: totalReports,
      unresolved: unresolvedReports,
      newLast7Days: newReportsLast7Days,
    },
    engagement: {
      totalChats: totalChats,
      totalMessages: totalMessages,
      avgMessagesPerChat: totalChats > 0 ? (totalMessages / totalChats).toFixed(2) : '0',
    },
    gamification: {
      totalPointsAwarded: totalPointsAwarded._sum.amount || 0,
      totalBadgesEarned: totalBadgesEarned,
      activeChallenges: activeChallenges,
    },
  };
};

/**
 * Get growth analytics (daily user/item growth over last 30 days)
 */
export const getGrowthAnalytics = async (days: number = 30) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const userGrowth = await prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
    SELECT
      DATE(created_at) as date,
      COUNT(*) as count
    FROM users
    WHERE created_at >= ${startDate}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `;

  const itemGrowth = await prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
    SELECT
      DATE(created_at) as date,
      COUNT(*) as count
    FROM items
    WHERE created_at >= ${startDate}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `;

  return {
    userGrowth: userGrowth.map((row) => ({
      date: row.date,
      count: Number(row.count),
    })),
    itemGrowth: itemGrowth.map((row) => ({
      date: row.date,
      count: Number(row.count),
    })),
  };
};

/**
 * Get recent platform activity
 */
export const getRecentActivity = async (limit: number = 20) => {
  const [recentUsers, recentItems, recentOffers, recentReports] = await Promise.all([
    prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        createdAt: true,
      },
    }),
    prisma.item.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.offer.findMany({
      take: 5,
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
        fromUser: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.report.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      where: { resolved: false },
      select: {
        id: true,
        targetType: true,
        reason: true,
        resolved: true,
        createdAt: true,
        reporter: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
  ]);

  return {
    recentUsers,
    recentItems,
    recentOffers,
    recentReports,
  };
};

/**
 * Get top users by reputation
 */
export const getTopUsers = async (limit: number = 10) => {
  const users = await prisma.user.findMany({
    take: limit,
    orderBy: { ratingAvg: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      reputationScore: true,
      ratingAvg: true,
      _count: {
        select: {
          items: true,
          offersFrom: true,
        },
      },
    },
  });

  // Convert ratingAvg from Decimal to number
  return users.map(user => ({
    ...user,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
  }));
};

/**
 * Get category statistics
 */
export const getCategoryStats = async () => {
  const categories = await prisma.category.findMany({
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

  // Sort by item count and take top 10
  return categories
    .sort((a, b) => b._count.items - a._count.items)
    .slice(0, 10);
};
