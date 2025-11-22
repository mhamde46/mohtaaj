import prisma from '../../../../config/database.config';
import { ItemStatus } from '@prisma/client';

/**
 * Get flagged/reported items and pending items awaiting approval
 */
export const getFlaggedItems = async (options: {
  page?: number;
  limit?: number;
  status?: ItemStatus;
}) => {
  const { page = 1, limit = 20, status } = options;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status) {
    where.status = status;
  } else {
    // Default to both pending and reported items
    where.status = { in: ['pending', 'reported'] };
  }

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        condition: true,
        images: true,
        status: true,
        views: true,
        favoritesCount: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            reputationScore: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            offers: true,
            chats: true,
          },
        },
      },
    }),
    prisma.item.count({ where }),
  ]);

  // Get reports for these items
  const itemIds = items.map((item) => item.id);
  const reports = await prisma.report.findMany({
    where: {
      targetType: 'item',
      targetId: { in: itemIds },
    },
    select: {
      targetId: true,
      reason: true,
      createdAt: true,
      reporter: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  // Group reports by item
  const itemsWithReports = items.map((item) => ({
    ...item,
    reports: reports.filter((r) => r.targetId === item.id),
  }));

  return {
    items: itemsWithReports,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Approve a flagged/pending item (set status to active)
 */
export const approveItem = async (itemId: string, adminNotes?: string) => {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new Error('Item not found');
  }

  // Update item status
  const updatedItem = await prisma.item.update({
    where: { id: itemId },
    data: { status: 'active' },
  });

  // Resolve all reports for this item
  await prisma.report.updateMany({
    where: {
      targetType: 'item',
      targetId: itemId,
      resolved: false,
    },
    data: {
      resolved: true,
      resolvedAt: new Date(),
      adminNotes: adminNotes || 'Item approved by admin',
    },
  });

  return updatedItem;
};

/**
 * Remove an item (soft delete by changing status)
 */
export const removeItem = async (itemId: string, reason: string, notifyOwner: boolean = true) => {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: {
      id: true,
      title: true,
      ownerId: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!item) {
    throw new Error('Item not found');
  }

  // Update item status to closed
  const updatedItem = await prisma.item.update({
    where: { id: itemId },
    data: {
      status: 'closed',
      closedAt: new Date(),
    },
  });

  // Resolve all reports for this item
  await prisma.report.updateMany({
    where: {
      targetType: 'item',
      targetId: itemId,
      resolved: false,
    },
    data: {
      resolved: true,
      resolvedAt: new Date(),
      adminNotes: `Item removed by admin. Reason: ${reason}`,
    },
  });

  // Send notification to owner if requested
  if (notifyOwner) {
    await prisma.notification.create({
      data: {
        userId: item.ownerId,
        type: 'system',
        title: 'Item Removed',
        body: `Your item "${item.title}" has been removed by an administrator. Reason: ${reason}`,
        data: {
          itemId: item.id,
          reason,
        },
      },
    });
  }

  return updatedItem;
};

/**
 * Feature/Unfeature an item
 */
export const toggleFeatureItem = async (itemId: string, featured: boolean) => {
  const item = await prisma.item.update({
    where: { id: itemId },
    data: { isFeatured: featured },
  });

  return item;
};

/**
 * Get all items with admin filters
 */
export const getAllItems = async (options: {
  page?: number;
  limit?: number;
  status?: ItemStatus;
  categoryId?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const {
    page = 1,
    limit = 20,
    status,
    categoryId,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = options;

  const skip = (page - 1) * limit;
  const where: any = {};

  if (status) where.status = status;
  if (categoryId) where.categoryId = categoryId;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        title: true,
        description: true,
        condition: true,
        images: true,
        city: true,
        price: true,
        isFree: true,
        isFeatured: true,
        status: true,
        views: true,
        favoritesCount: true,
        createdAt: true,
        closedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            reputationScore: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            offers: true,
            chats: true,
            favorites: true,
          },
        },
      },
    }),
    prisma.item.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
