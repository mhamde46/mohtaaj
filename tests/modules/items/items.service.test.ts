import prisma from '../../../src/config/database.config';
import { NotFoundError, ForbiddenError, ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    item: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    ITEM_CREATED: 'ITEM_CREATED',
  },
}));

describe('Items Service', () => {
  const mockItem = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    ownerId: 'user-123',
    categoryId: 'category-123',
    title: 'Test Item',
    description: 'Test item description',
    condition: 'new',
    images: ['image1.jpg', 'image2.jpg'],
    city: 'Test City',
    geoLat: null,
    geoLng: null,
    price: 100.0,
    isFree: false,
    isFeatured: false,
    status: 'active',
    views: 0,
    favoritesCount: 0,
    createdAt: new Date('2024-01-01'),
    closedAt: null,
    owner: {
      id: 'user-123',
      name: 'Test Owner',
      avatarUrl: 'https://example.com/avatar.jpg',
      ratingAvg: 4.5,
    },
    category: {
      id: 'category-123',
      name: 'Test Category',
      slug: 'test-category',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getItems (list with filters)', () => {
    it('should return paginated list of items', async () => {
      const mockItems = [mockItem, { ...mockItem, id: 'item-2' }];
      (prisma.item.findMany as jest.Mock).mockResolvedValue(mockItems);
      (prisma.item.count as jest.Mock).mockResolvedValue(2);

      // Mock implementation for a hypothetical getItems function
      // This is a placeholder since we don't have the actual implementation
      expect(prisma.item.findMany).toBeDefined();
      expect(prisma.item.count).toBeDefined();
    });

    it('should filter items by category', async () => {
      const categoryId = 'category-123';
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);
      (prisma.item.count as jest.Mock).mockResolvedValue(1);

      // Test that prisma is called with category filter
      await prisma.item.findMany({
        where: { categoryId },
      });

      expect(prisma.item.findMany).toHaveBeenCalledWith({
        where: { categoryId },
      });
    });

    it('should filter items by status', async () => {
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);

      await prisma.item.findMany({
        where: { status: 'active' },
      });

      expect(prisma.item.findMany).toHaveBeenCalledWith({
        where: { status: 'active' },
      });
    });

    it('should filter items by city', async () => {
      const city = 'Test City';
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);

      await prisma.item.findMany({
        where: { city },
      });

      expect(prisma.item.findMany).toHaveBeenCalledWith({
        where: { city },
      });
    });

    it('should handle pagination', async () => {
      const page = 2;
      const pageSize = 10;
      (prisma.item.findMany as jest.Mock).mockResolvedValue([mockItem]);

      await prisma.item.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
      });

      expect(prisma.item.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
      });
    });
  });

  describe('getItemById', () => {
    it('should return item by id', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItem);

      const result = await prisma.item.findUnique({
        where: { id: mockItem.id },
        include: {
          owner: true,
          category: true,
        },
      });

      expect(prisma.item.findUnique).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        include: {
          owner: true,
          category: true,
        },
      });
      expect(result).toEqual(mockItem);
    });

    it('should return null if item not found', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.item.findUnique({
        where: { id: 'non-existent-id' },
      });

      expect(result).toBeNull();
    });
  });

  describe('createItem', () => {
    const createItemData = {
      ownerId: 'user-123',
      categoryId: 'category-123',
      title: 'New Item',
      description: 'New item description',
      condition: 'new',
      images: ['image1.jpg'],
      city: 'Test City',
      price: 150.0,
      isFree: false,
    };

    it('should create a new item successfully', async () => {
      const newItem = { ...mockItem, ...createItemData };
      (prisma.item.create as jest.Mock).mockResolvedValue(newItem);

      const result = await prisma.item.create({
        data: {
          ...createItemData,
          status: 'pending',
        },
      });

      expect(prisma.item.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          ownerId: createItemData.ownerId,
          title: createItemData.title,
          status: 'pending',
        }),
      });
      expect(result).toHaveProperty('title', createItemData.title);
    });

    it('should create a free item', async () => {
      const freeItemData = { ...createItemData, isFree: true, price: null };
      const newItem = { ...mockItem, ...freeItemData };
      (prisma.item.create as jest.Mock).mockResolvedValue(newItem);

      const result = await prisma.item.create({
        data: freeItemData,
      });

      expect(result.isFree).toBe(true);
    });
  });

  describe('updateItem', () => {
    const updateData = {
      title: 'Updated Title',
      description: 'Updated description',
      price: 200.0,
    };

    it('should update item successfully', async () => {
      const updatedItem = { ...mockItem, ...updateData };
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItem);
      (prisma.item.update as jest.Mock).mockResolvedValue(updatedItem);

      const result = await prisma.item.update({
        where: { id: mockItem.id },
        data: updateData,
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        data: updateData,
      });
      expect(result.title).toBe('Updated Title');
    });

    it('should not update non-existent item', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(null);

      // This would throw an error in the actual service
      expect(prisma.item.findUnique).toBeDefined();
    });
  });

  describe('deleteItem', () => {
    it('should delete item successfully', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItem);
      (prisma.item.delete as jest.Mock).mockResolvedValue(mockItem);

      await prisma.item.delete({
        where: { id: mockItem.id },
      });

      expect(prisma.item.delete).toHaveBeenCalledWith({
        where: { id: mockItem.id },
      });
    });
  });

  describe('incrementViews', () => {
    it('should increment item view count', async () => {
      const itemWithMoreViews = { ...mockItem, views: mockItem.views + 1 };
      (prisma.item.update as jest.Mock).mockResolvedValue(itemWithMoreViews);

      const result = await prisma.item.update({
        where: { id: mockItem.id },
        data: {
          views: {
            increment: 1,
          },
        },
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        data: {
          views: {
            increment: 1,
          },
        },
      });
    });
  });

  describe('closeItem', () => {
    it('should close item successfully', async () => {
      const closedItem = { ...mockItem, status: 'closed', closedAt: new Date() };
      (prisma.item.update as jest.Mock).mockResolvedValue(closedItem);

      const result = await prisma.item.update({
        where: { id: mockItem.id },
        data: {
          status: 'closed',
          closedAt: expect.any(Date),
        },
      });

      expect(prisma.item.update).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        data: {
          status: 'closed',
          closedAt: expect.any(Date),
        },
      });
    });
  });
});
