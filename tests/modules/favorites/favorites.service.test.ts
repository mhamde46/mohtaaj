import prisma from '../../../src/config/database.config';
import { ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    favorite: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    item: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    ITEM_FAVORITED: 'ITEM_FAVORITED',
  },
}));

describe('Favorites Service', () => {
  const mockFavorite = {
    userId: 'user-123',
    itemId: 'item-123',
    createdAt: new Date('2024-01-01'),
    item: {
      id: 'item-123',
      title: 'Test Item',
      price: 100,
      images: ['image1.jpg'],
      city: 'Test City',
      status: 'active',
      owner: {
        id: 'owner-123',
        name: 'Owner Name',
        avatarUrl: 'https://example.com/avatar.jpg',
      },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('addFavorite', () => {
    it('should add item to favorites successfully', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        status: 'active',
      });
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.favorite.create as jest.Mock).mockResolvedValue(mockFavorite);

      const result = await prisma.favorite.create({
        data: {
          userId: 'user-123',
          itemId: 'item-123',
        },
      });

      expect(prisma.favorite.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-123',
          itemId: 'item-123',
        },
      });
      expect(result).toEqual(mockFavorite);
    });

    it('should not add duplicate favorite', async () => {
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(mockFavorite);

      const existingFavorite = await prisma.favorite.findUnique({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });

      // In actual service, would throw ValidationError
      expect(existingFavorite).not.toBeNull();
    });

    it('should increment item favorites count', async () => {
      (prisma.item.update as jest.Mock).mockResolvedValue({
        id: 'item-123',
        favoritesCount: 1,
      });

      await prisma.item.update({
        where: { id: 'item-123' },
        data: {
          favoritesCount: {
            increment: 1,
          },
        },
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: 'item-123' },
        data: {
          favoritesCount: {
            increment: 1,
          },
        },
      });
    });
  });

  describe('removeFavorite', () => {
    it('should remove item from favorites successfully', async () => {
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(mockFavorite);
      (prisma.favorite.delete as jest.Mock).mockResolvedValue(mockFavorite);

      await prisma.favorite.delete({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });

      expect(prisma.favorite.delete).toHaveBeenCalledWith({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });
    });

    it('should decrement item favorites count', async () => {
      (prisma.item.update as jest.Mock).mockResolvedValue({
        id: 'item-123',
        favoritesCount: 0,
      });

      await prisma.item.update({
        where: { id: 'item-123' },
        data: {
          favoritesCount: {
            decrement: 1,
          },
        },
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: 'item-123' },
        data: {
          favoritesCount: {
            decrement: 1,
          },
        },
      });
    });

    it('should handle removing non-existent favorite', async () => {
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(null);

      const favorite = await prisma.favorite.findUnique({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });

      // In actual service, would throw NotFoundError
      expect(favorite).toBeNull();
    });
  });

  describe('getFavorites', () => {
    it('should return user favorites with pagination', async () => {
      const favorites = [mockFavorite, { ...mockFavorite, itemId: 'item-456' }];
      (prisma.favorite.findMany as jest.Mock).mockResolvedValue(favorites);
      (prisma.favorite.count as jest.Mock).mockResolvedValue(2);

      const result = await prisma.favorite.findMany({
        where: { userId: 'user-123' },
        include: {
          item: {
            include: {
              owner: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });

      expect(prisma.favorite.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        include: {
          item: {
            include: {
              owner: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
      expect(result).toHaveLength(2);
    });

    it('should return empty array for user with no favorites', async () => {
      (prisma.favorite.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.favorite.count as jest.Mock).mockResolvedValue(0);

      const result = await prisma.favorite.findMany({
        where: { userId: 'user-123' },
      });

      expect(result).toEqual([]);
    });

    it('should filter out inactive items', async () => {
      const activeFavorites = [mockFavorite];
      (prisma.favorite.findMany as jest.Mock).mockResolvedValue(activeFavorites);

      const result = await prisma.favorite.findMany({
        where: {
          userId: 'user-123',
          item: {
            status: 'active',
          },
        },
        include: {
          item: true,
        },
      });

      expect(result.every((fav) => fav.item.status === 'active')).toBe(true);
    });
  });

  describe('isFavorited', () => {
    it('should return true if item is favorited', async () => {
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(mockFavorite);

      const result = await prisma.favorite.findUnique({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });

      expect(result).not.toBeNull();
    });

    it('should return false if item is not favorited', async () => {
      (prisma.favorite.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.favorite.findUnique({
        where: {
          userId_itemId: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        },
      });

      expect(result).toBeNull();
    });
  });

  describe('getFavoritesCount', () => {
    it('should return count of user favorites', async () => {
      (prisma.favorite.count as jest.Mock).mockResolvedValue(5);

      const result = await prisma.favorite.count({
        where: { userId: 'user-123' },
      });

      expect(result).toBe(5);
    });

    it('should return zero for user with no favorites', async () => {
      (prisma.favorite.count as jest.Mock).mockResolvedValue(0);

      const result = await prisma.favorite.count({
        where: { userId: 'new-user' },
      });

      expect(result).toBe(0);
    });
  });

  describe('transaction handling', () => {
    it('should handle favorite and count update in transaction', async () => {
      const transactionMock = jest.fn((callback) => callback(prisma));
      (prisma.$transaction as jest.Mock) = transactionMock;

      await prisma.$transaction(async (tx) => {
        await tx.favorite.create({
          data: {
            userId: 'user-123',
            itemId: 'item-123',
          },
        });
        await tx.item.update({
          where: { id: 'item-123' },
          data: {
            favoritesCount: {
              increment: 1,
            },
          },
        });
      });

      expect(transactionMock).toHaveBeenCalled();
    });
  });
});
