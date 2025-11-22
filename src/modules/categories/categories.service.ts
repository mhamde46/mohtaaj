import { Prisma } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  CreateCategoryInput,
  UpdateCategoryInput,
  GetCategoriesQuery,
} from './categories.validators';
import {
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';

// Category Response Interface
export interface ICategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  iconUrl: string | null;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  parent?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  children?: ICategoryResponse[];
  _count?: {
    items: number;
    children: number;
  };
}

// Sanitize Category Response
const sanitizeCategory = (category: any): ICategoryResponse => {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    iconUrl: category.iconUrl,
    parentId: category.parentId,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    ...(category.parent && {
      parent: {
        id: category.parent.id,
        name: category.parent.name,
        slug: category.parent.slug,
      },
    }),
    ...(category.children && {
      children: category.children.map(sanitizeCategory),
    }),
    ...(category._count && { _count: category._count }),
  };
};

// Create Category
export const createCategory = async (
  data: CreateCategoryInput
): Promise<ICategoryResponse> => {
  // Check if slug already exists
  const existingSlug = await prisma.category.findUnique({
    where: { slug: data.slug },
  });

  if (existingSlug) {
    throw new ConflictError('Category with this slug already exists');
  }

  // Check if name already exists
  const existingName = await prisma.category.findUnique({
    where: { name: data.name },
  });

  if (existingName) {
    throw new ConflictError('Category with this name already exists');
  }

  // If parentId is provided, validate it exists
  if (data.parentId) {
    const parent = await prisma.category.findUnique({
      where: { id: data.parentId },
    });

    if (!parent) {
      throw new NotFoundError('Parent category not found');
    }
  }

  // Create category
  const category = await prisma.category.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description ?? null,
      iconUrl: data.iconUrl ?? null,
      parentId: data.parentId ?? null,
      sortOrder: data.sortOrder,
    },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  return sanitizeCategory(category);
};

// Get Categories with Filters and Pagination
export const getCategories = async (
  query: GetCategoriesQuery
): Promise<IPaginatedResponse<ICategoryResponse>> => {
  const { page, limit, parentId, isActive, search } = query;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: Prisma.CategoryWhereInput = {
    ...(parentId !== undefined && { parentId }),
    ...(isActive !== undefined && { isActive }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  // Fetch categories and total count
  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            items: true,
            children: true,
          },
        },
      },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    items: categories.map(sanitizeCategory),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get All Categories (Tree Structure)
export const getCategoriesTree = async (): Promise<ICategoryResponse[]> => {
  // Get all root categories (no parent)
  const rootCategories = await prisma.category.findMany({
    where: {
      parentId: null,
      isActive: true,
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              items: true,
              children: true,
            },
          },
        },
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  return rootCategories.map(sanitizeCategory);
};

// Get Single Category by ID
export const getCategoryById = async (categoryId: string): Promise<ICategoryResponse> => {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              items: true,
              children: true,
            },
          },
        },
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  return sanitizeCategory(category);
};

// Get Category by Slug
export const getCategoryBySlug = async (slug: string): Promise<ICategoryResponse> => {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              items: true,
              children: true,
            },
          },
        },
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  return sanitizeCategory(category);
};

// Update Category
export const updateCategory = async (
  categoryId: string,
  data: UpdateCategoryInput
): Promise<ICategoryResponse> => {
  // Find category
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  // Check if new slug already exists (if provided and different)
  if (data.slug && data.slug !== category.slug) {
    const existingSlug = await prisma.category.findUnique({
      where: { slug: data.slug },
    });

    if (existingSlug) {
      throw new ConflictError('Category with this slug already exists');
    }
  }

  // Check if new name already exists (if provided and different)
  if (data.name && data.name !== category.name) {
    const existingName = await prisma.category.findUnique({
      where: { name: data.name },
    });

    if (existingName) {
      throw new ConflictError('Category with this name already exists');
    }
  }

  // Validate parentId if provided
  if (data.parentId !== undefined) {
    if (data.parentId === categoryId) {
      throw new ValidationError('Category cannot be its own parent');
    }

    if (data.parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: data.parentId },
      });

      if (!parent) {
        throw new NotFoundError('Parent category not found');
      }

      // Check for circular reference
      let current = parent;
      while (current.parentId) {
        if (current.parentId === categoryId) {
          throw new ValidationError('Circular reference detected in category hierarchy');
        }
        const next = await prisma.category.findUnique({
          where: { id: current.parentId },
        });
        if (!next) break;
        current = next;
      }
    }
  }

  // Update category
  const updatedCategory = await prisma.category.update({
    where: { id: categoryId },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.slug && { slug: data.slug }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.iconUrl !== undefined && { iconUrl: data.iconUrl }),
      ...(data.parentId !== undefined && { parentId: data.parentId }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  return sanitizeCategory(updatedCategory);
};

// Delete Category
export const deleteCategory = async (categoryId: string): Promise<void> => {
  // Find category
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    include: {
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  // Check if category has items
  if (category._count.items > 0) {
    throw new ValidationError(
      `Cannot delete category with ${category._count.items} items. Please reassign or delete items first.`
    );
  }

  // Check if category has children
  if (category._count.children > 0) {
    throw new ValidationError(
      `Cannot delete category with ${category._count.children} subcategories. Please delete or reassign subcategories first.`
    );
  }

  // Delete category
  await prisma.category.delete({
    where: { id: categoryId },
  });
};

// Get Popular Categories (by active item count)
export const getPopularCategories = async (limit: number = 10): Promise<ICategoryResponse[]> => {
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
      items: {
        some: {
          status: 'active',
        },
      },
    },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      _count: {
        select: {
          items: true,
          children: true,
        },
      },
    },
  });

  // Sort by item count and take top N
  return categories
    .sort((a, b) => b._count.items - a._count.items)
    .slice(0, limit)
    .map(sanitizeCategory);
};
