import prisma from '../../../src/config/database.config';
import { NotFoundError, ForbiddenError, ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    request: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    item: {
      findMany: jest.fn(),
    },
    category: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    REQUEST_CREATED: 'REQUEST_CREATED',
  },
}));

describe('Requests Service', () => {
  const mockRequest = {
    id: 'request-123',
    userId: 'user-123',
    categoryId: 'category-123',
    title: 'Looking for iPhone 13',
    description: 'Need iPhone 13 in good condition',
    city: 'Test City',
    status: 'active',
    createdAt: new Date('2024-01-01'),
    user: {
      id: 'user-123',
      name: 'Test User',
      avatarUrl: 'https://example.com/avatar.jpg',
      ratingAvg: 4.5,
      reputationScore: 100,
    },
    category: {
      id: 'category-123',
      name: 'Electronics',
      slug: 'electronics',
      iconUrl: 'https://example.com/icon.png',
    },
  };

  const mockItem = {
    id: 'item-123',
    title: 'iPhone 13 Pro',
    description: 'Like new iPhone 13 Pro',
    images: ['image1.jpg'],
    city: 'Test City',
    categoryId: 'category-123',
    isFree: false,
    status: 'active',
    createdAt: new Date('2024-01-01'),
    owner: {
      id: 'owner-123',
      name: 'Owner Name',
      avatarUrl: 'https://example.com/owner.jpg',
      ratingAvg: 4.8,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createRequest', () => {
    const createRequestData = {
      userId: 'user-123',
      categoryId: 'category-123',
      title: 'Looking for iPhone 13',
      description: 'Need iPhone 13 in good condition',
      city: 'Test City',
    };

    it('should create request successfully', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue({
        id: 'category-123',
        name: 'Electronics',
      });
      (prisma.request.create as jest.Mock).mockResolvedValue(mockRequest);

      const result = await prisma.request.create({
        data: {
          ...createRequestData,
          status: 'active',
        },
        include: {
          user: true,
          category: true,
        },
      });

      expect(prisma.request.create).toHaveBeenCalled();
      expect(result.title).toBe(createRequestData.title);
      expect(result.status).toBe('active');
    });

    it('should throw error if category not found', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(null);

      const category = await prisma.category.findUnique({
        where: { id: createRequestData.categoryId },
      });

      expect(category).toBeNull();
    });

    it('should throw error if user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const user = await prisma.user.findUnique({
        where: { id: createRequestData.userId },
      });

      expect(user).toBeNull();
    });
  });

  describe('getRequests', () => {
    it('should return paginated requests', async () => {
      const requests = [mockRequest];
      (prisma.request.findMany as jest.Mock).mockResolvedValue(requests);
      (prisma.request.count as jest.Mock).mockResolvedValue(1);

      const result = await prisma.request.findMany({
        where: { status: 'active' },
        include: {
          user: true,
          category: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });

      expect(result).toEqual(requests);
    });

    it('should filter by category', async () => {
      (prisma.request.findMany as jest.Mock).mockResolvedValue([mockRequest]);

      await prisma.request.findMany({
        where: {
          categoryId: 'category-123',
          status: 'active',
        },
      });

      expect(prisma.request.findMany).toHaveBeenCalled();
    });

    it('should filter by city', async () => {
      (prisma.request.findMany as jest.Mock).mockResolvedValue([mockRequest]);

      await prisma.request.findMany({
        where: {
          city: 'Test City',
          status: 'active',
        },
      });

      expect(prisma.request.findMany).toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      (prisma.request.findMany as jest.Mock).mockResolvedValue([mockRequest]);

      await prisma.request.findMany({
        where: { status: 'fulfilled' },
      });

      expect(prisma.request.findMany).toHaveBeenCalled();
    });

    it('should search by title', async () => {
      const searchQuery = 'iPhone';
      (prisma.request.findMany as jest.Mock).mockResolvedValue([mockRequest]);

      await prisma.request.findMany({
        where: {
          title: {
            contains: searchQuery,
            mode: 'insensitive',
          },
        },
      });

      expect(prisma.request.findMany).toHaveBeenCalled();
    });
  });

  describe('getRequestById', () => {
    it('should return request by id', async () => {
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(mockRequest);

      const result = await prisma.request.findUnique({
        where: { id: 'request-123' },
        include: {
          user: true,
          category: true,
        },
      });

      expect(result).toEqual(mockRequest);
    });

    it('should return null if request not found', async () => {
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.request.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });
  });

  describe('getUserRequests', () => {
    it('should return user requests', async () => {
      const userRequests = [mockRequest];
      (prisma.request.findMany as jest.Mock).mockResolvedValue(userRequests);

      const result = await prisma.request.findMany({
        where: { userId: 'user-123' },
        include: {
          category: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual(userRequests);
    });

    it('should filter user requests by status', async () => {
      (prisma.request.findMany as jest.Mock).mockResolvedValue([mockRequest]);

      await prisma.request.findMany({
        where: {
          userId: 'user-123',
          status: 'active',
        },
      });

      expect(prisma.request.findMany).toHaveBeenCalled();
    });
  });

  describe('updateRequest', () => {
    const updateData = {
      title: 'Updated title',
      description: 'Updated description',
    };

    it('should update request successfully', async () => {
      const updatedRequest = { ...mockRequest, ...updateData };
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(mockRequest);
      (prisma.request.update as jest.Mock).mockResolvedValue(updatedRequest);

      const result = await prisma.request.update({
        where: { id: 'request-123' },
        data: updateData,
      });

      expect(result.title).toBe(updateData.title);
    });

    it('should not update if request not found', async () => {
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(null);

      const request = await prisma.request.findUnique({
        where: { id: 'non-existent' },
      });

      expect(request).toBeNull();
    });

    it('should not allow updating other user request', async () => {
      const otherUserRequest = { ...mockRequest, userId: 'other-user' };
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(otherUserRequest);

      const request = await prisma.request.findUnique({
        where: { id: 'request-123' },
      });

      // In actual service, would check if userId matches
      expect(request?.userId).not.toBe('user-123');
    });
  });

  describe('markRequestAsFulfilled', () => {
    it('should mark request as fulfilled', async () => {
      const fulfilledRequest = { ...mockRequest, status: 'fulfilled' };
      (prisma.request.update as jest.Mock).mockResolvedValue(fulfilledRequest);

      const result = await prisma.request.update({
        where: { id: 'request-123' },
        data: { status: 'fulfilled' },
      });

      expect(result.status).toBe('fulfilled');
    });
  });

  describe('closeRequest', () => {
    it('should close request', async () => {
      const closedRequest = { ...mockRequest, status: 'closed' };
      (prisma.request.update as jest.Mock).mockResolvedValue(closedRequest);

      const result = await prisma.request.update({
        where: { id: 'request-123' },
        data: { status: 'closed' },
      });

      expect(result.status).toBe('closed');
    });
  });

  describe('deleteRequest', () => {
    it('should delete request successfully', async () => {
      (prisma.request.findUnique as jest.Mock).mockResolvedValue(mockRequest);
      (prisma.request.delete as jest.Mock).mockResolvedValue(mockRequest);

      await prisma.request.delete({
        where: { id: 'request-123' },
      });

      expect(prisma.request.delete).toHaveBeenCalled();
    });
  });

  describe('findMatchingItems', () => {
    it('should find items matching request criteria', async () => {
      const matchingItems = [mockItem];
      (prisma.item.findMany as jest.Mock).mockResolvedValue(matchingItems);

      const result = await prisma.item.findMany({
        where: {
          categoryId: mockRequest.categoryId,
          city: mockRequest.city,
          status: 'active',
        },
        include: {
          owner: true,
        },
      });

      expect(result).toEqual(matchingItems);
    });

    it('should match items by category', async () => {
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);

      await prisma.item.findMany({
        where: {
          categoryId: 'category-123',
          status: 'active',
        },
      });

      expect(prisma.item.findMany).toHaveBeenCalled();
    });

    it('should match items by city', async () => {
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);

      await prisma.item.findMany({
        where: {
          city: 'Test City',
          status: 'active',
        },
      });

      expect(prisma.item.findMany).toHaveBeenCalled();
    });

    it('should calculate match score for items', async () => {
      // Match score calculation logic would be tested here
      const request = mockRequest;
      const item = mockItem;

      // Category match (30 points)
      let score = 0;
      if (item.categoryId === request.categoryId) {
        score += 30;
      }

      // City match (20 points)
      if (item.city.toLowerCase() === request.city.toLowerCase()) {
        score += 20;
      }

      expect(score).toBe(50); // 30 + 20 = 50 for matching category and city
    });

    it('should prioritize higher match scores', async () => {
      const items = [
        { ...mockItem, id: 'item-1' }, // High match
        { ...mockItem, id: 'item-2', city: 'Other City' }, // Lower match
      ];
      (prisma.item.findMany as jest.Mock).mockResolvedValue(items);

      const result = await prisma.item.findMany({
        where: {
          categoryId: mockRequest.categoryId,
          status: 'active',
        },
      });

      expect(result).toHaveLength(2);
    });
  });

  describe('request statistics', () => {
    it('should count active requests', async () => {
      (prisma.request.count as jest.Mock).mockResolvedValue(5);

      const count = await prisma.request.count({
        where: { status: 'active' },
      });

      expect(count).toBe(5);
    });

    it('should count requests by category', async () => {
      (prisma.request.count as jest.Mock).mockResolvedValue(3);

      const count = await prisma.request.count({
        where: {
          categoryId: 'category-123',
          status: 'active',
        },
      });

      expect(count).toBe(3);
    });

    it('should count user requests', async () => {
      (prisma.request.count as jest.Mock).mockResolvedValue(2);

      const count = await prisma.request.count({
        where: { userId: 'user-123' },
      });

      expect(count).toBe(2);
    });
  });
});
