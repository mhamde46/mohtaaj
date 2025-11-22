import prisma from '../../../src/config/database.config';
import { NotFoundError, ValidationError, ForbiddenError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    rating: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      aggregate: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

// Import after mocking
import { getMyProfile, updateMyProfile } from '../../../src/modules/users/users.service';

describe('Users Service', () => {
  const mockUser = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    name: 'Test User',
    phone: '+1234567890',
    email: 'test@example.com',
    city: 'Test City',
    country: 'Test Country',
    avatarUrl: 'https://example.com/avatar.jpg',
    ratingAvg: 4.5,
    reputationScore: 100,
    isVerified: true,
    createdAt: new Date('2024-01-01'),
    lastActive: new Date('2024-01-15'),
    role: 'user',
    _count: {
      items: 5,
      ratingsReceived: 10,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getMyProfile', () => {
    it('should return user profile successfully', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await getMyProfile(mockUser.id);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        select: expect.objectContaining({
          id: true,
          name: true,
          email: true,
          phone: true,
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
        }),
      });

      expect(result).toHaveProperty('id', mockUser.id);
      expect(result).toHaveProperty('name', mockUser.name);
      expect(result).toHaveProperty('email', mockUser.email);
      expect(result).toHaveProperty('itemsCount', 5);
      expect(result).toHaveProperty('ratingsCount', 10);
      expect(result.ratingAvg).toBe(4.5);
    });

    it('should throw NotFoundError if user does not exist', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(getMyProfile('non-existent-id')).rejects.toThrow(NotFoundError);
    });

    it('should handle user with no ratings', async () => {
      const userWithNoRatings = {
        ...mockUser,
        ratingAvg: 0,
        _count: {
          items: 0,
          ratingsReceived: 0,
        },
      };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(userWithNoRatings);

      const result = await getMyProfile(mockUser.id);

      expect(result.ratingAvg).toBe(0);
      expect(result.itemsCount).toBe(0);
      expect(result.ratingsCount).toBe(0);
    });
  });

  describe('updateMyProfile', () => {
    const updateData = {
      name: 'Updated Name',
      city: 'New City',
      country: 'New Country',
    };

    it('should update user profile successfully', async () => {
      const updatedUser = { ...mockUser, ...updateData };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await updateMyProfile(mockUser.id, updateData);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: expect.objectContaining({
          ...updateData,
          lastActive: expect.any(Date),
        }),
        select: expect.any(Object),
      });
    });

    it('should throw NotFoundError if user does not exist', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(updateMyProfile('non-existent-id', updateData)).rejects.toThrow(NotFoundError);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should update only provided fields', async () => {
      const partialUpdate = { name: 'New Name Only' };
      const updatedUser = { ...mockUser, name: 'New Name Only' };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      await updateMyProfile(mockUser.id, partialUpdate);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: expect.objectContaining({
          name: 'New Name Only',
          lastActive: expect.any(Date),
        }),
        select: expect.any(Object),
      });
    });

    it('should handle avatar URL update', async () => {
      const updateWithAvatar = {
        avatarUrl: 'https://example.com/new-avatar.jpg',
      };
      const updatedUser = { ...mockUser, ...updateWithAvatar };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      await updateMyProfile(mockUser.id, updateWithAvatar);

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            avatarUrl: 'https://example.com/new-avatar.jpg',
          }),
        })
      );
    });
  });
});
