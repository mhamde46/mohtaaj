import { Prisma, RequestStatus, ItemStatus } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';
import { CreateRequestInput, UpdateRequestInput } from './requests.validators';

// Request Response Interface
export interface IRequestResponse {
  id: string;
  userId: string;
  categoryId: string;
  title: string;
  description: string;
  city: string;
  status: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    ratingAvg: number;
    reputationScore: number;
  };
  category?: {
    id: string;
    name: string;
    slug: string;
    iconUrl: string | null;
  };
}

// Matched Item Interface
export interface IMatchedItem {
  id: string;
  title: string;
  description: string;
  images: string[];
  city: string;
  categoryId: string;
  isFree: boolean;
  status: string;
  createdAt: Date;
  matchScore: number; // 0-100 based on relevance
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
    ratingAvg: number;
  };
}

// Sanitize Request Response
const sanitizeRequest = (request: any): IRequestResponse => {
  return {
    id: request.id,
    userId: request.userId,
    categoryId: request.categoryId,
    title: request.title,
    description: request.description,
    city: request.city,
    status: request.status,
    createdAt: request.createdAt,
    ...(request.user && {
      user: {
        id: request.user.id,
        name: request.user.name,
        avatarUrl: request.user.avatarUrl,
        ratingAvg: parseFloat(request.user.ratingAvg?.toString() || '0'),
        reputationScore: request.user.reputationScore,
      },
    }),
    ...(request.category && {
      category: {
        id: request.category.id,
        name: request.category.name,
        slug: request.category.slug,
        iconUrl: request.category.iconUrl,
      },
    }),
  };
};

// Calculate match score between request and item
const calculateMatchScore = (
  request: any,
  item: any
): number => {
  let score = 0;

  // Category match (30 points)
  if (item.categoryId === request.categoryId) {
    score += 30;
  }

  // City match (20 points)
  if (item.city.toLowerCase() === request.city.toLowerCase()) {
    score += 20;
  }

  // Title keyword matching (25 points)
  const requestTitleWords = request.title.toLowerCase().split(/\s+/);
  const itemTitleWords = item.title.toLowerCase().split(/\s+/);
  const titleMatches = requestTitleWords.filter((word: string) =>
    itemTitleWords.some((itemWord: string) => itemWord.includes(word) || word.includes(itemWord))
  );
  score += Math.min(25, (titleMatches.length / requestTitleWords.length) * 25);

  // Description keyword matching (25 points)
  const requestDescWords = request.description.toLowerCase().split(/\s+/).slice(0, 20);
  const itemDescription = item.description.toLowerCase();
  const descMatches = requestDescWords.filter((word: string) =>
    word.length > 3 && itemDescription.includes(word)
  );
  score += Math.min(25, (descMatches.length / Math.min(requestDescWords.length, 10)) * 25);

  return Math.round(score);
};

// Create Request
export const createRequest = async (
  userId: string,
  data: CreateRequestInput
): Promise<IRequestResponse> => {
  // Validate user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Validate category exists
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  // Create request
  const request = await prisma.request.create({
    data: {
      userId,
      categoryId: data.categoryId,
      title: data.title,
      description: data.description,
      city: data.city,
      status: RequestStatus.active,
    },
    include: {
      user: {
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
  });

  return sanitizeRequest(request);
};

// Get Requests with Filters
export const getRequests = async (
  page: number = 1,
  limit: number = 20,
  filters?: {
    categoryId?: string;
    city?: string;
    status?: RequestStatus;
    search?: string;
  }
): Promise<IPaginatedResponse<IRequestResponse>> => {
  const skip = (page - 1) * limit;

  const where: Prisma.RequestWhereInput = {
    ...(filters?.categoryId && { categoryId: filters.categoryId }),
    ...(filters?.city && { city: { contains: filters.city, mode: 'insensitive' } }),
    ...(filters?.status && { status: filters.status }),
    ...(filters?.search && {
      OR: [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ],
    }),
  };

  const [requests, total] = await Promise.all([
    prisma.request.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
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
    }),
    prisma.request.count({ where }),
  ]);

  return {
    items: requests.map(sanitizeRequest),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Request by ID
export const getRequestById = async (
  requestId: string
): Promise<IRequestResponse> => {
  const request = await prisma.request.findUnique({
    where: { id: requestId },
    include: {
      user: {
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
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  return sanitizeRequest(request);
};

// Update Request
export const updateRequest = async (
  requestId: string,
  userId: string,
  data: UpdateRequestInput
): Promise<IRequestResponse> => {
  // Find request
  const request = await prisma.request.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  // Verify ownership
  if (request.userId !== userId) {
    throw new ForbiddenError('You do not have permission to update this request');
  }

  // Verify request is not closed
  if (request.status === RequestStatus.closed) {
    throw new ValidationError('Cannot update closed requests');
  }

  // If updating category, validate it exists
  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });
    if (!category) {
      throw new NotFoundError('Category not found');
    }
  }

  // Update request
  const updatedRequest = await prisma.request.update({
    where: { id: requestId },
    data: {
      ...(data.categoryId && { categoryId: data.categoryId }),
      ...(data.title && { title: data.title }),
      ...(data.description && { description: data.description }),
      ...(data.city && { city: data.city }),
      ...(data.status && { status: data.status }),
    },
    include: {
      user: {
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
  });

  return sanitizeRequest(updatedRequest);
};

// Delete Request
export const deleteRequest = async (
  requestId: string,
  userId: string
): Promise<void> => {
  // Find request
  const request = await prisma.request.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  // Verify ownership
  if (request.userId !== userId) {
    throw new ForbiddenError('You do not have permission to delete this request');
  }

  // Delete request
  await prisma.request.delete({
    where: { id: requestId },
  });
};

// Close Request
export const closeRequest = async (
  requestId: string,
  userId: string
): Promise<IRequestResponse> => {
  // Find request
  const request = await prisma.request.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  // Verify ownership
  if (request.userId !== userId) {
    throw new ForbiddenError('You do not have permission to close this request');
  }

  // Verify request is active
  if (request.status !== RequestStatus.active) {
    throw new ValidationError('Only active requests can be closed');
  }

  // Close request
  const closedRequest = await prisma.request.update({
    where: { id: requestId },
    data: {
      status: RequestStatus.closed,
    },
    include: {
      user: {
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
  });

  return sanitizeRequest(closedRequest);
};

// Find Matching Items for Request
export const findMatches = async (
  requestId: string,
  userId: string,
  limit: number = 20
): Promise<IMatchedItem[]> => {
  // Get request
  const request = await prisma.request.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  // Verify ownership
  if (request.userId !== userId) {
    throw new ForbiddenError('You do not have permission to view matches for this request');
  }

  // Find matching items
  const items = await prisma.item.findMany({
    where: {
      status: ItemStatus.active,
      // Same category or same city
      OR: [
        { categoryId: request.categoryId },
        { city: { contains: request.city, mode: 'insensitive' } },
      ],
    },
    take: 100, // Get more to calculate scores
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
        },
      },
    },
  });

  // Calculate match scores and filter
  const matchedItems: IMatchedItem[] = items
    .map((item: any) => {
      const matchScore = calculateMatchScore(request, item);
      return {
        id: item.id,
        title: item.title,
        description: item.description,
        images: item.images,
        city: item.city,
        categoryId: item.categoryId,
        isFree: item.isFree,
        status: item.status,
        createdAt: item.createdAt,
        matchScore,
        owner: {
          id: item.owner.id,
          name: item.owner.name,
          avatarUrl: item.owner.avatarUrl,
          ratingAvg: parseFloat(item.owner.ratingAvg?.toString() || '0'),
        },
      };
    })
    .filter((item) => item.matchScore >= 20) // Only return items with at least 20% match
    .sort((a, b) => b.matchScore - a.matchScore) // Sort by match score
    .slice(0, limit);

  return matchedItems;
};

// Check New Item Against Active Requests
export const checkNewItemAgainstRequests = async (
  itemId: string
): Promise<void> => {
  // Get item
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    include: {
      owner: true,
    },
  });

  if (!item) {
    return;
  }

  // Find active requests that might match
  const requests = await prisma.request.findMany({
    where: {
      status: RequestStatus.active,
      OR: [
        { categoryId: item.categoryId },
        { city: { contains: item.city, mode: 'insensitive' } },
      ],
    },
    include: {
      user: true,
    },
  });

  // Calculate match scores and notify users
  const matches = requests
    .map((request: any) => ({
      request,
      matchScore: calculateMatchScore(request, item),
    }))
    .filter((match) => match.matchScore >= 40); // Only notify for good matches (40%+)

  // Send notifications to request owners about matching item
  if (matches.length > 0) {
    console.log(
      `Found ${matches.length} matching requests for new item ${item.id}`
    );

    // Send notification to each matching request owner
    for (const match of matches) {
      try {
        const { sendRequestFulfilledNotification } = await import(
          '../notifications/notifications.service'
        );
        await sendRequestFulfilledNotification(
          match.request.userId,
          item.title,
          match.request.id,
          item.id
        );
        console.log(
          `Notified user ${match.request.user.name} about matching item (${match.matchScore}% match)`
        );
      } catch (notifError) {
        console.error(
          `Error sending notification to user ${match.request.userId}:`,
          notifError
        );
        // Continue with other notifications even if one fails
      }
    }
  }
};

// Get User's Requests
export const getUserRequests = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  status?: RequestStatus
): Promise<IPaginatedResponse<IRequestResponse>> => {
  const skip = (page - 1) * limit;

  const where: Prisma.RequestWhereInput = {
    userId,
    ...(status && { status }),
  };

  const [requests, total] = await Promise.all([
    prisma.request.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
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
    }),
    prisma.request.count({ where }),
  ]);

  return {
    items: requests.map(sanitizeRequest),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
