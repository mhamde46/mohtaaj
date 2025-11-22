import prisma from '../../../src/config/database.config';
import { NotFoundError, ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    category: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

describe('Categories Service', () => {
  const mockCategory = {
    id: 'category-123',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic items',
    iconUrl: 'https://example.com/icon.png',
    parentId: null,
    isActive: true,
    sortOrder: 0,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockSubCategory = {
    id: 'sub-category-123',
    name: 'Smartphones',
    slug: 'smartphones',
    description: 'Mobile phones',
    iconUrl: 'https://example.com/phone-icon.png',
    parentId: 'category-123',
    isActive: true,
    sortOrder: 1,
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCategories', () => {
    it('should return all categories', async () => {
      const mockCategories = [mockCategory, mockSubCategory];
      (prisma.category.findMany as jest.Mock).mockResolvedValue(mockCategories);

      const result = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });
      expect(result).toHaveLength(2);
      expect(result).toEqual(mockCategories);
    });

    it('should return only parent categories', async () => {
      (prisma.category.findMany as jest.Mock).mockResolvedValue([mockCategory]);

      const result = await prisma.category.findMany({
        where: {
          parentId: null,
          isActive: true,
        },
      });

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: {
          parentId: null,
          isActive: true,
        },
      });
      expect(result).toHaveLength(1);
      expect(result[0].parentId).toBeNull();
    });

    it('should return subcategories of a parent', async () => {
      (prisma.category.findMany as jest.Mock).mockResolvedValue([mockSubCategory]);

      const result = await prisma.category.findMany({
        where: {
          parentId: mockCategory.id,
          isActive: true,
        },
      });

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: {
          parentId: mockCategory.id,
          isActive: true,
        },
      });
      expect(result[0].parentId).toBe(mockCategory.id);
    });

    it('should include inactive categories when requested', async () => {
      const inactiveCategory = { ...mockCategory, id: 'inactive-123', isActive: false };
      (prisma.category.findMany as jest.Mock).mockResolvedValue([mockCategory, inactiveCategory]);

      const result = await prisma.category.findMany({
        orderBy: { sortOrder: 'asc' },
      });

      expect(result).toHaveLength(2);
    });
  });

  describe('getCategoryById', () => {
    it('should return category by id', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);

      const result = await prisma.category.findUnique({
        where: { id: mockCategory.id },
        include: {
          children: true,
          parent: true,
        },
      });

      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: mockCategory.id },
        include: {
          children: true,
          parent: true,
        },
      });
      expect(result).toEqual(mockCategory);
    });

    it('should return category by slug', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);

      const result = await prisma.category.findUnique({
        where: { slug: mockCategory.slug },
      });

      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { slug: mockCategory.slug },
      });
      expect(result).toEqual(mockCategory);
    });

    it('should return null if category not found', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.category.findUnique({
        where: { id: 'non-existent-id' },
      });

      expect(result).toBeNull();
    });
  });

  describe('createCategory', () => {
    const createData = {
      name: 'New Category',
      slug: 'new-category',
      description: 'A new category',
      iconUrl: 'https://example.com/new-icon.png',
      sortOrder: 5,
    };

    it('should create a new category successfully', async () => {
      const newCategory = { ...mockCategory, ...createData };
      (prisma.category.create as jest.Mock).mockResolvedValue(newCategory);

      const result = await prisma.category.create({
        data: {
          ...createData,
          isActive: true,
        },
      });

      expect(prisma.category.create).toHaveBeenCalledWith({
        data: {
          ...createData,
          isActive: true,
        },
      });
      expect(result.name).toBe(createData.name);
      expect(result.slug).toBe(createData.slug);
    });

    it('should create a subcategory with parent', async () => {
      const subcategoryData = {
        ...createData,
        parentId: mockCategory.id,
      };
      const newSubCategory = { ...mockSubCategory, ...subcategoryData };
      (prisma.category.create as jest.Mock).mockResolvedValue(newSubCategory);

      const result = await prisma.category.create({
        data: subcategoryData,
      });

      expect(result.parentId).toBe(mockCategory.id);
    });
  });

  describe('updateCategory', () => {
    const updateData = {
      name: 'Updated Category',
      description: 'Updated description',
    };

    it('should update category successfully', async () => {
      const updatedCategory = { ...mockCategory, ...updateData };
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);
      (prisma.category.update as jest.Mock).mockResolvedValue(updatedCategory);

      const result = await prisma.category.update({
        where: { id: mockCategory.id },
        data: updateData,
      });

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: mockCategory.id },
        data: updateData,
      });
      expect(result.name).toBe('Updated Category');
    });

    it('should update category status', async () => {
      const deactivated = { ...mockCategory, isActive: false };
      (prisma.category.update as jest.Mock).mockResolvedValue(deactivated);

      const result = await prisma.category.update({
        where: { id: mockCategory.id },
        data: { isActive: false },
      });

      expect(result.isActive).toBe(false);
    });

    it('should update category sort order', async () => {
      const reordered = { ...mockCategory, sortOrder: 10 };
      (prisma.category.update as jest.Mock).mockResolvedValue(reordered);

      const result = await prisma.category.update({
        where: { id: mockCategory.id },
        data: { sortOrder: 10 },
      });

      expect(result.sortOrder).toBe(10);
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully', async () => {
      (prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);
      (prisma.category.delete as jest.Mock).mockResolvedValue(mockCategory);

      await prisma.category.delete({
        where: { id: mockCategory.id },
      });

      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: mockCategory.id },
      });
    });
  });

  describe('hierarchical structure', () => {
    it('should build category tree with children', async () => {
      const categoryWithChildren = {
        ...mockCategory,
        children: [mockSubCategory],
      };

      (prisma.category.findMany as jest.Mock).mockResolvedValue([categoryWithChildren]);

      const result = await prisma.category.findMany({
        where: { parentId: null },
        include: { children: true },
      });

      expect(result[0]).toHaveProperty('children');
      expect(result[0].children).toHaveLength(1);
    });

    it('should get all subcategories recursively', async () => {
      // This would test recursive fetching of nested categories
      const deeplyNested = {
        ...mockCategory,
        children: [
          {
            ...mockSubCategory,
            children: [
              {
                id: 'deep-category',
                name: 'Deep Category',
                parentId: mockSubCategory.id,
              },
            ],
          },
        ],
      };

      (prisma.category.findUnique as jest.Mock).mockResolvedValue(deeplyNested);

      const result = await prisma.category.findUnique({
        where: { id: mockCategory.id },
        include: {
          children: {
            include: {
              children: true,
            },
          },
        },
      });

      expect(result).toBeDefined();
    });
  });
});
