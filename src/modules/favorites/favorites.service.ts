import { Prisma, ItemStatus } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';

// Favorite Response Interface
export interface IFavoriteResponse {
  userId: string;
  itemId: string;
  createdAt: Date;
}

// Item with Favorite Info Interface
export interface IItemWithFavorite {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    iconUrl: string | null;
  };
  condition: string | null;
  images: string[];
  city: string;
  geoLat: string | null;
  geoLng: string | null;
  isFree: boolean;
  isFeatured: boolean;
  status: string;
  views: number;
  favoritesCount: number;
  createdAt: Date;
  closedAt: Date | null;
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
    ratingAvg: number;
    reputationScore: number;
  };
  favoriteInfo: {
    favoritedAt: Date;
  };
}

// Sanitize Favorite Response
const sanitizeFavorite = (favorite: any): IFavoriteResponse => {
  return {
    userId: favorite.userId,
    itemId: favorite.itemId,
    createdAt: favorite.createdAt,
  };
};

// Sanitize Item with Favorite Info
const sanitizeItemWithFavorite = (item: any, favoriteInfo: any): IItemWithFavorite => {
  return {
    id: item.id,
    ownerId: item.ownerId,
    title: item.title,
    description: item.description,
    categoryId: item.categoryId,
    ...(item.category && {
      category: {
        id: item.category.id,
        name: item.category.name,
        slug: item.category.slug,
        iconUrl: item.category.iconUrl,
      },
    }),
    condition: item.condition,
    images: item.images,
    city: item.city,
    geoLat: item.geoLat ? item.geoLat.toString() : null,
    geoLng: item.geoLng ? item.geoLng.toString() : null,
    isFree: item.isFree,
    isFeatured: item.isFeatured,
    status: item.status,
    views: item.views,
    favoritesCount: item.favoritesCount,
    createdAt: item.createdAt,
    closedAt: item.closedAt,
    owner: {
      id: item.owner.id,
      name: item.owner.name,
      avatarUrl: item.owner.avatarUrl,
      ratingAvg: parseFloat(item.owner.ratingAvg?.toString() || '0'),
      reputationScore: item.owner.reputationScore,
    },
    favoriteInfo: {
      favoritedAt: favoriteInfo.createdAt,
    },
  };
};

// Add Favorite
export const addFavorite = async (
  userId: string,
  itemId: string
): Promise<IFavoriteResponse> => {
  // Check if item exists and is active
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  if (item.status !== ItemStatus.active) {
    throw new ValidationError('Cannot favorite inactive items');
  }

  // Check if user is trying to favorite their own item
  if (item.ownerId === userId) {
    throw new ValidationError('Cannot favorite your own item');
  }

  // Check if already favorited
  const existingFavorite = await prisma.favorite.findUnique({
    where: {
      userId_itemId: {
        userId,
        itemId,
      },
    },
  });

  if (existingFavorite) {
    throw new ConflictError('Item already favorited');
  }

  // Create favorite and increment count in a transaction
  const [favorite] = await prisma.$transaction([
    prisma.favorite.create({
      data: {
        userId,
        itemId,
      },
    }),
    prisma.item.update({
      where: { id: itemId },
      data: {
        favoritesCount: {
          increment: 1,
        },
      },
    }),
  ]);

  return sanitizeFavorite(favorite);
};

// Remove Favorite
export const removeFavorite = async (
  userId: string,
  itemId: string
): Promise<void> => {
  // Check if favorite exists
  const favorite = await prisma.favorite.findUnique({
    where: {
      userId_itemId: {
        userId,
        itemId,
      },
    },
  });

  if (!favorite) {
    throw new NotFoundError('Favorite not found');
  }

  // Delete favorite and decrement count in a transaction
  await prisma.$transaction([
    prisma.favorite.delete({
      where: {
        userId_itemId: {
          userId,
          itemId,
        },
      },
    }),
    prisma.item.update({
      where: { id: itemId },
      data: {
        favoritesCount: {
          decrement: 1,
        },
      },
    }),
  ]);
};

// Get User Favorites
export const getUserFavorites = async (
  userId: string,
  page: number = 1,
  limit: number = 20
): Promise<IPaginatedResponse<IItemWithFavorite>> => {
  const skip = (page - 1) * limit;

  // Fetch favorites with item details
  const [favorites, total] = await Promise.all([
    prisma.favorite.findMany({
      where: {
        userId,
      },
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        item: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                ratingAvg: true,
                reputationScore: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
                iconUrl: true,
              },
            },
          },
        },
      },
    }),
    prisma.favorite.count({
      where: {
        userId,
      },
    }),
  ]);

  // Map to item with favorite info
  const items = favorites.map((fav) =>
    sanitizeItemWithFavorite(fav.item, { createdAt: fav.createdAt })
  );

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

// Check if Item is Favorited by User
export const isItemFavorited = async (
  userId: string,
  itemId: string
): Promise<boolean> => {
  const favorite = await prisma.favorite.findUnique({
    where: {
      userId_itemId: {
        userId,
        itemId,
      },
    },
  });

  return !!favorite;
};

// Get Favorite Count for Item
export const getFavoriteCount = async (itemId: string): Promise<number> => {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: { favoritesCount: true },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  return item.favoritesCount;
};
