import prisma from '../../config/database.config';
import { NotFoundError, ValidationError, ForbiddenError } from '../../common/types/error.types';
import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';

interface IUpdateProfileData {
  name?: string;
  city?: string;
  country?: string;
  avatarUrl?: string | null;
}

interface IChangePasswordData {
  oldPassword: string;
  newPassword: string;
}

interface IRateUserData {
  rating: number;
  comment?: string;
  itemId: string;
}

export const getMyProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      city: true,
      country: true,
      avatarUrl: true,
      ratingAvg: true,
      reputationScore: true,
      isVerified: true,
      createdAt: true,
      lastActive: true,
      role: true,
      _count: {
        select: {
          items: true,
          ratingsReceived: true,
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return {
    ...user,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
    itemsCount: user._count.items,
    ratingsCount: user._count.ratingsReceived,
  };
};

export const updateMyProfile = async (userId: string, data: IUpdateProfileData) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...data,
      lastActive: new Date(),
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      city: true,
      country: true,
      avatarUrl: true,
      ratingAvg: true,
      reputationScore: true,
      isVerified: true,
      createdAt: true,
      lastActive: true,
      role: true,
    },
  });

  return {
    ...updatedUser,
    ratingAvg: parseFloat(updatedUser.ratingAvg?.toString() || '0'),
  };
};

export const changePassword = async (userId: string, data: IChangePasswordData) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const isValidPassword = await bcrypt.compare(data.oldPassword, user.passwordHash);
  if (!isValidPassword) {
    throw new ValidationError('Old password is incorrect');
  }

  if (data.oldPassword === data.newPassword) {
    throw new ValidationError('New password must be different from old password');
  }

  const hashedPassword = await bcrypt.hash(data.newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: hashedPassword,
      passwordChangedAt: new Date(),
      lastActive: new Date(),
    },
  });

  return { message: 'Password changed successfully' };
};

export const getUserById = async (userId: string, requesterId?: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      phone: requesterId === userId ? true : false,
      email: requesterId === userId ? true : false,
      city: true,
      country: true,
      avatarUrl: true,
      ratingAvg: true,
      reputationScore: true,
      isVerified: true,
      createdAt: true,
      lastActive: true,
      role: requesterId === userId ? true : false,
      _count: {
        select: {
          items: true,
          ratingsReceived: true,
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const result: any = {
    id: user.id,
    name: user.name,
    city: user.city,
    country: user.country,
    avatarUrl: user.avatarUrl,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
    reputationScore: user.reputationScore,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
    lastActive: user.lastActive,
    itemsCount: user._count.items,
    ratingsCount: user._count.ratingsReceived,
  };

  if (requesterId === userId) {
    result.phone = user.phone;
    result.email = user.email;
    result.role = user.role;
  }

  return result;
};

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

  return users.map(user => ({
    ...user,
    ratingAvg: parseFloat(user.ratingAvg?.toString() || '0'),
  }));
};

export const getUserItems = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  status?: string
) => {
  const skip = (page - 1) * limit;

  const where: Prisma.ItemWhereInput = {
    ownerId: userId,
    ...(status && { status: status as any }),
  };

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        condition: true,
        images: true,
        city: true,
        isFree: true,
        isFeatured: true,
        status: true,
        views: true,
        favoritesCount: true,
        createdAt: true,
        closedAt: true,
      },
    }),
    prisma.item.count({ where }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUserRatings = async (userId: string, page: number = 1, limit: number = 20) => {
  const skip = (page - 1) * limit;

  const [ratings, total] = await Promise.all([
    prisma.rating.findMany({
      where: {
        toUserId: userId,
      },
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        fromUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
          },
        },
        item: {
          select: {
            id: true,
            title: true,
            images: true,
          },
        },
      },
    }),
    prisma.rating.count({
      where: {
        toUserId: userId,
      },
    }),
  ]);

  return {
    ratings,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const rateUser = async (
  fromUserId: string,
  toUserId: string,
  data: IRateUserData
) => {
  if (fromUserId === toUserId) {
    throw new ValidationError('You cannot rate yourself');
  }

  const toUser = await prisma.user.findUnique({
    where: { id: toUserId },
  });

  if (!toUser) {
    throw new NotFoundError('User not found');
  }

  const item = await prisma.item.findUnique({
    where: { id: data.itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  if (item.ownerId !== toUserId) {
    throw new ForbiddenError('You can only rate the item owner');
  }

  const existingRating = await prisma.rating.findUnique({
    where: {
      fromUserId_toUserId_itemId: {
        fromUserId,
        toUserId,
        itemId: data.itemId,
      },
    },
  });

  if (existingRating) {
    throw new ValidationError('You have already rated this user for this item');
  }

  // Build data object conditionally to avoid undefined
  const ratingData: Prisma.RatingCreateInput = {
    rating: data.rating,
    fromUser: {
      connect: { id: fromUserId },
    },
    toUser: {
      connect: { id: toUserId },
    },
    item: {
      connect: { id: data.itemId },
    },
    ...(data.comment !== undefined && { comment: data.comment }),
  };

  const rating = await prisma.rating.create({
    data: ratingData,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      fromUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },
    },
  });

  await calculateAverageRating(toUserId);

  return rating;
};

export const calculateAverageRating = async (userId: string): Promise<void> => {
  const result = await prisma.rating.aggregate({
    where: {
      toUserId: userId,
    },
    _avg: {
      rating: true,
    },
  });

  const avgRating = result._avg.rating || 0;

  await prisma.user.update({
    where: { id: userId },
    data: {
      ratingAvg: avgRating,
    },
  });
};