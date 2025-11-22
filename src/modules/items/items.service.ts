import { Prisma, ItemStatus } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  CreateItemInput,
  UpdateItemInput,
  GetItemsQuery,
  FeatureItemInput,
} from './items.validators';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';
import { emitGameEvent, GameEvents } from '../../events';

// Item Response Interface
export interface IItemResponse {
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
  price: string | null;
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
  _count?: {
    chats: number;
    offers: number;
    favorites: number;
  };
}

// Sanitize Item Response
const sanitizeItem = (item: any): IItemResponse => {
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
    price: item.price ? item.price.toString() : null,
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
    ...(item._count && { _count: item._count }),
  };
};

// Create Item
export const createItem = async (
  userId: string,
  data: CreateItemInput
): Promise<IItemResponse> => {
  // Validate user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Validate category exists and is active
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });

  if (!category) {
    throw new NotFoundError('Category not found. Please select a valid category.');
  }

  if (!category.isActive) {
    throw new ValidationError('The selected category is not active. Please choose another category.');
  }

  // Create item (status defaults to 'pending' from schema)
  const item = await prisma.item.create({
    data: {
      ownerId: userId,
      title: data.title,
      description: data.description,
      categoryId: data.categoryId,
      condition: data.condition ?? null,
      images: data.images,
      city: data.city,
      geoLat: data.geoLat ?? null,
      geoLng: data.geoLng ?? null,
      price: data.price ?? null,
      isFree: data.isFree,
      // status will default to 'pending' - admin must approve
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  // Check item against active requests (async, no need to wait)
  import('../requests/requests.service')
    .then((requestService) => {
      requestService.checkNewItemAgainstRequests(item.id);
    })
    .catch((err) => console.error('Failed to check item against requests:', err));

  // Emit game event for gamification (async, non-blocking)
  emitGameEvent(GameEvents.ITEM_POSTED, {
    userId,
    itemId: item.id,
    categoryId: item.categoryId,
    isFree: item.isFree,
    city: item.city,
  }).catch((err) => console.error('Failed to emit ITEM_POSTED event:', err));

  return sanitizeItem(item);
};

// Get Items with Filters and Pagination
export const getItems = async (
  query: GetItemsQuery
): Promise<IPaginatedResponse<IItemResponse>> => {
  const {
    page,
    limit,
    categoryId,
    condition,
    status,
    city,
    isFree,
    isFeatured,
    search,
    sortBy,
    sortOrder,
    minLat,
    maxLat,
    minLng,
    maxLng,
    minPrice,
    maxPrice,
  } = query;
  const skip = (page - 1) * limit;

  // Debug: Log price filter values
  // if (minPrice !== undefined || maxPrice !== undefined) {
  //   console.log('Price Filter Debug:', {
  //     minPrice,
  //     maxPrice,
  //     minPriceType: typeof minPrice,
  //     maxPriceType: typeof maxPrice,
  //   });
  // }

  // Build where clause
  const where: Prisma.ItemWhereInput = {
    ...(categoryId && { categoryId }),
    ...(condition && { condition }),
    // If status is explicitly provided, use it; otherwise exclude pending items
    ...(status ? { status } : { status: { not: ItemStatus.pending } }),
    ...(city && { city: { contains: city, mode: 'insensitive' } }),
    ...(isFree !== undefined && { isFree }),
    ...(isFeatured !== undefined && { isFeatured }),
    ...(search && {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
    // Geo-location filtering
    ...(minLat !== undefined &&
      maxLat !== undefined && {
        geoLat: {
          gte: minLat,
          lte: maxLat,
        },
      }),
    ...(minLng !== undefined &&
      maxLng !== undefined && {
        geoLng: {
          gte: minLng,
          lte: maxLng,
        },
      }),
    // Price filtering
    ...(minPrice !== undefined &&
      maxPrice !== undefined && {
        price: {
          gte: minPrice,
          lte: maxPrice,
        },
      }),
  };

  // Debug: Log the complete where clause
  //console.log('Where Clause:', JSON.stringify(where, null, 2));

  // Build order by clause
  const orderBy: Prisma.ItemOrderByWithRelationInput = {
    [sortBy]: sortOrder,
  };

  // Fetch items and total count
  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy,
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
        _count: {
          select: {
            chats: true,
            offers: true,
            favorites: true,
          },
        },
      },
    }),
    prisma.item.count({ where }),
  ]);

  return {
    items: items.map(sanitizeItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Single Item by ID
export const getItemById = async (itemId: string): Promise<IItemResponse> => {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  // Increment view count (async, no need to wait)
  prisma.item
    .update({
      where: { id: itemId },
      data: { views: { increment: 1 } },
    })
    .catch((err) => console.error('Failed to increment views:', err));

  return sanitizeItem(item);
};

// Update Item
export const updateItem = async (
  itemId: string,
  userId: string,
  data: UpdateItemInput
): Promise<IItemResponse> => {
  // Find item
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  // Check ownership
  if (item.ownerId !== userId) {
    throw new ForbiddenError('You do not have permission to update this item');
  }

  // Check if item is closed or reported
  if (item.status === ItemStatus.closed || item.status === ItemStatus.reported) {
    throw new ValidationError('Cannot update closed or reported items');
  }

  // Validate category if it's being changed
  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new NotFoundError('Category not found. Please select a valid category.');
    }

    if (!category.isActive) {
      throw new ValidationError('The selected category is not active. Please choose another category.');
    }
  }

  // Update item
  const updatedItem = await prisma.item.update({
    where: { id: itemId },
    data: {
      ...(data.title && { title: data.title }),
      ...(data.description && { description: data.description }),
      ...(data.categoryId && { categoryId: data.categoryId }),
      ...(data.condition !== undefined && { condition: data.condition }),
      ...(data.images && { images: data.images }),
      ...(data.city && { city: data.city }),
      ...(data.geoLat !== undefined && { geoLat: data.geoLat }),
      ...(data.geoLng !== undefined && { geoLng: data.geoLng }),
      ...(data.price !== undefined && { price: data.price }),
      ...(data.isFree !== undefined && { isFree: data.isFree }),
      ...(data.status && { status: data.status }),
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  return sanitizeItem(updatedItem);
};

// Delete Item
export const deleteItem = async (
  itemId: string,
  userId: string,
  userRole: string
): Promise<void> => {
  // Find item
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  // Check ownership or admin role
  if (item.ownerId !== userId && userRole !== 'admin') {
    throw new ForbiddenError('You do not have permission to delete this item');
  }

  // Delete item (cascade will handle related records)
  await prisma.item.delete({
    where: { id: itemId },
  });
};

// Close Item
export const closeItem = async (
  itemId: string,
  userId: string
): Promise<IItemResponse> => {
  // Find item
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  // Check ownership
  if (item.ownerId !== userId) {
    throw new ForbiddenError('You do not have permission to close this item');
  }

  // Check if already closed
  if (item.status === ItemStatus.closed) {
    throw new ValidationError('Item is already closed');
  }

  // Close item
  const closedItem = await prisma.item.update({
    where: { id: itemId },
    data: {
      status: ItemStatus.closed,
      closedAt: new Date(),
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  // Emit game event for gamification (async, non-blocking)
  emitGameEvent(GameEvents.ITEM_CLOSED, {
    userId,
    itemId: closedItem.id,
    categoryId: closedItem.categoryId,
    isFree: closedItem.isFree,
    city: closedItem.city,
  }).catch((err) => console.error('Failed to emit ITEM_CLOSED event:', err));

  return sanitizeItem(closedItem);
};

// Feature/Unfeature Item (Admin only)
export const featureItem = async (
  itemId: string,
  data: FeatureItemInput
): Promise<IItemResponse> => {
  // Find item
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  // Update featured status
  const featuredItem = await prisma.item.update({
    where: { id: itemId },
    data: {
      isFeatured: data.isFeatured,
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  // Emit game event for gamification when item is featured (async, non-blocking)
  if (data.isFeatured) {
    emitGameEvent(GameEvents.ITEM_FEATURED, {
      userId: featuredItem.ownerId,
      itemId: featuredItem.id,
      categoryId: featuredItem.categoryId,
      isFree: featuredItem.isFree,
      city: featuredItem.city,
    }).catch((err) => console.error('Failed to emit ITEM_FEATURED event:', err));
  }

  return sanitizeItem(featuredItem);
};

// Get Featured Items
export const getFeaturedItems = async (
  limit: number = 10
): Promise<IItemResponse[]> => {
  const items = await prisma.item.findMany({
    where: {
      isFeatured: true,
      status: ItemStatus.active,
    },
    take: limit,
    orderBy: {
      createdAt: 'desc',
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  return items.map(sanitizeItem);
};

// Get User's Items
export const getUserItems = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  status?: ItemStatus
): Promise<IPaginatedResponse<IItemResponse>> => {
  const skip = (page - 1) * limit;

  const where: Prisma.ItemWhereInput = {
    ownerId: userId,
    ...(status && { status }),
  };

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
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
        _count: {
          select: {
            chats: true,
            offers: true,
            favorites: true,
          },
        },
      },
    }),
    prisma.item.count({ where }),
  ]);

  return {
    items: items.map(sanitizeItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Items by Category
export const getItemsByCategory = async (
  categoryIdOrSlug: string,
  page: number = 1,
  limit: number = 20
): Promise<IPaginatedResponse<IItemResponse>> => {
  const skip = (page - 1) * limit;

  // Check if it's a UUID or slug
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryIdOrSlug);

  let categoryId = categoryIdOrSlug;
  if (!isUUID) {
    // It's a slug, find the category ID
    const category = await prisma.category.findUnique({
      where: { slug: categoryIdOrSlug },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundError('Category not found');
    }
    categoryId = category.id;
  }

  const where: Prisma.ItemWhereInput = {
    categoryId,
    status: ItemStatus.active,
  };

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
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
        _count: {
          select: {
            chats: true,
            offers: true,
            favorites: true,
          },
        },
      },
    }),
    prisma.item.count({ where }),
  ]);

  return {
    items: items.map(sanitizeItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Similar Items (based on category and city)
export const getSimilarItems = async (
  itemId: string,
  limit: number = 5
): Promise<IItemResponse[]> => {
  // Get the reference item
  const refItem = await prisma.item.findUnique({
    where: { id: itemId },
    select: { categoryId: true, city: true },
  });

  if (!refItem) {
    throw new NotFoundError('Item not found');
  }

  // Find similar items
  const items = await prisma.item.findMany({
    where: {
      id: { not: itemId },
      categoryId: refItem.categoryId,
      city: refItem.city,
      status: ItemStatus.active,
    },
    take: limit,
    orderBy: {
      createdAt: 'desc',
    },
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
      _count: {
        select: {
          chats: true,
          offers: true,
          favorites: true,
        },
      },
    },
  });

  return items.map(sanitizeItem);
};
