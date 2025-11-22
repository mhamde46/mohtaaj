import { Prisma, OfferStatus, ItemStatus } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
  ConflictError,
} from '../../common/types/error.types';
import { IPaginatedResponse } from '../../common/types/response.types';
import { CreateOfferInput } from './offers.validators';
import { emitGameEvent, GameEvents } from '../../events';

// Offer Response Interface
export interface IOfferResponse {
  id: string;
  itemId: string;
  fromUserId: string;
  toUserId: string;
  note: string | null;
  status: string;
  createdAt: Date;
  item?: {
    id: string;
    title: string;
    images: string[];
    city: string;
    status: string;
  };
  fromUser?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    ratingAvg: number;
    reputationScore: number;
  };
  toUser?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    ratingAvg: number;
    reputationScore: number;
  };
}

// Sanitize Offer Response
const sanitizeOffer = (offer: any): IOfferResponse => {
  return {
    id: offer.id,
    itemId: offer.itemId,
    fromUserId: offer.fromUserId,
    toUserId: offer.toUserId,
    note: offer.note,
    status: offer.status,
    createdAt: offer.createdAt,
    ...(offer.item && {
      item: {
        id: offer.item.id,
        title: offer.item.title,
        images: offer.item.images,
        city: offer.item.city,
        status: offer.item.status,
      },
    }),
    ...(offer.fromUser && {
      fromUser: {
        id: offer.fromUser.id,
        name: offer.fromUser.name,
        avatarUrl: offer.fromUser.avatarUrl,
        ratingAvg: parseFloat(offer.fromUser.ratingAvg?.toString() || '0'),
        reputationScore: offer.fromUser.reputationScore,
      },
    }),
    ...(offer.toUser && {
      toUser: {
        id: offer.toUser.id,
        name: offer.toUser.name,
        avatarUrl: offer.toUser.avatarUrl,
        ratingAvg: parseFloat(offer.toUser.ratingAvg?.toString() || '0'),
        reputationScore: offer.toUser.reputationScore,
      },
    }),
  };
};

// Create Offer
export const createOffer = async (
  fromUserId: string,
  data: CreateOfferInput
): Promise<IOfferResponse> => {
  const { itemId, toUserId, note } = data;

  // Validate users exist
  const [fromUser, toUser] = await Promise.all([
    prisma.user.findUnique({ where: { id: fromUserId } }),
    prisma.user.findUnique({ where: { id: toUserId } }),
  ]);

  if (!fromUser) {
    throw new NotFoundError('Sender user not found');
  }

  if (!toUser) {
    throw new NotFoundError('Recipient user not found');
  }

  // Validate item exists and is active
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  if (item.status !== ItemStatus.active) {
    throw new ValidationError('Cannot make offer on inactive items');
  }

  // Validate business rules
  if (fromUserId === toUserId) {
    throw new ValidationError('Cannot send offer to yourself');
  }

  if (item.ownerId !== toUserId) {
    throw new ValidationError('Recipient must be the item owner');
  }

  if (fromUserId === item.ownerId) {
    throw new ValidationError('Cannot make offer on your own item');
  }

  // Check for existing pending offer
  const existingOffer = await prisma.offer.findFirst({
    where: {
      itemId,
      fromUserId,
      toUserId,
      status: OfferStatus.pending,
    },
  });

  if (existingOffer) {
    throw new ConflictError('You already have a pending offer for this item');
  }

  // Create offer
  const offer = await prisma.offer.create({
    data: {
      itemId,
      fromUserId,
      toUserId,
      note: note ?? null,
      status: OfferStatus.pending,
    },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          city: true,
          status: true,
        },
      },
      fromUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
      toUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
    },
  });

  // Send notification to item owner about new offer
  try {
    const { sendNewOfferNotification } = await import(
      '../notifications/notifications.service'
    );
    await sendNewOfferNotification(
      offer.toUserId,
      item.title,
      fromUser.name,
      offer.id,
      offer.itemId
    );
  } catch (notifError) {
    console.error('Error sending new offer notification:', notifError);
    // Don't throw - notification failure shouldn't stop offer creation
  }

  return sanitizeOffer(offer);
};

// Get Received Offers
export const getReceivedOffers = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  status?: OfferStatus
): Promise<IPaginatedResponse<IOfferResponse>> => {
  const skip = (page - 1) * limit;

  const where: Prisma.OfferWhereInput = {
    toUserId: userId,
    ...(status && { status }),
  };

  const [offers, total] = await Promise.all([
    prisma.offer.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        item: {
          select: {
            id: true,
            title: true,
            images: true,
            city: true,
            status: true,
          },
        },
        fromUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
        toUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
      },
    }),
    prisma.offer.count({ where }),
  ]);

  return {
    items: offers.map(sanitizeOffer),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Sent Offers
export const getSentOffers = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  status?: OfferStatus
): Promise<IPaginatedResponse<IOfferResponse>> => {
  const skip = (page - 1) * limit;

  const where: Prisma.OfferWhereInput = {
    fromUserId: userId,
    ...(status && { status }),
  };

  const [offers, total] = await Promise.all([
    prisma.offer.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        item: {
          select: {
            id: true,
            title: true,
            images: true,
            city: true,
            status: true,
          },
        },
        fromUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
        toUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
      },
    }),
    prisma.offer.count({ where }),
  ]);

  return {
    items: offers.map(sanitizeOffer),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Accept Offer
export const acceptOffer = async (
  offerId: string,
  userId: string
): Promise<IOfferResponse> => {
  // Find offer
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      item: true,
    },
  });

  if (!offer) {
    throw new NotFoundError('Offer not found');
  }

  // Verify user is the recipient
  if (offer.toUserId !== userId) {
    throw new ForbiddenError('Only the recipient can accept this offer');
  }

  // Verify offer is pending
  if (offer.status !== OfferStatus.pending) {
    throw new ValidationError('Only pending offers can be accepted');
  }

  // Verify item is still active
  if (offer.item.status !== ItemStatus.active) {
    throw new ValidationError('Cannot accept offer for inactive item');
  }

  // Accept offer and award points in transaction
  const [updatedOffer] = await prisma.$transaction([
    prisma.offer.update({
      where: { id: offerId },
      data: {
        status: OfferStatus.accepted,
      },
      include: {
        item: {
          select: {
            id: true,
            title: true,
            images: true,
            city: true,
            status: true,
          },
        },
        fromUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
        toUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            ratingAvg: true,
            reputationScore: true,
          },
        },
      },
    }),
    // Award 30 points to sender
    prisma.user.update({
      where: { id: offer.fromUserId },
      data: {
        reputationScore: {
          increment: 30,
        },
      },
    }),
    // Award 30 points to recipient
    prisma.user.update({
      where: { id: offer.toUserId },
      data: {
        reputationScore: {
          increment: 30,
        },
      },
    }),
  ]);

  // Emit game events for gamification (async, non-blocking)
  // Badge awarding is handled automatically by event listeners
  Promise.all([
    emitGameEvent(GameEvents.OFFER_ACCEPTED, {
      userId: offer.fromUserId,
      offerId: offer.id,
      itemId: offer.itemId,
      role: 'sender',
    }).catch((err) => console.error('Failed to emit OFFER_ACCEPTED event:', err)),
    emitGameEvent(GameEvents.OFFER_ACCEPTED, {
      userId: offer.toUserId,
      offerId: offer.id,
      itemId: offer.itemId,
      role: 'recipient',
    }).catch((err) => console.error('Failed to emit OFFER_ACCEPTED event:', err)),
  ]);

  // Send notification to sender
  try {
    const { sendOfferAcceptedNotification } = await import(
      '../notifications/notifications.service'
    );
    await sendOfferAcceptedNotification(
      offer.fromUserId,
      offer.item.title,
      offer.id,
      offer.itemId
    );
  } catch (notifError) {
    console.error('Error sending offer accepted notification:', notifError);
    // Don't throw - notification failure shouldn't stop offer acceptance
  }

  return sanitizeOffer(updatedOffer);
};

// Reject Offer
export const rejectOffer = async (
  offerId: string,
  userId: string
): Promise<IOfferResponse> => {
  // Find offer
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
  });

  if (!offer) {
    throw new NotFoundError('Offer not found');
  }

  // Verify user is the recipient
  if (offer.toUserId !== userId) {
    throw new ForbiddenError('Only the recipient can reject this offer');
  }

  // Verify offer is pending
  if (offer.status !== OfferStatus.pending) {
    throw new ValidationError('Only pending offers can be rejected');
  }

  // Reject offer
  const updatedOffer = await prisma.offer.update({
    where: { id: offerId },
    data: {
      status: OfferStatus.rejected,
    },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          city: true,
          status: true,
        },
      },
      fromUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
      toUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
    },
  });

  // Send notification to sender about offer rejection
  try {
    const { sendOfferRejectedNotification } = await import(
      '../notifications/notifications.service'
    );
    await sendOfferRejectedNotification(
      offer.fromUserId,
      updatedOffer.item.title,
      offer.id,
      offer.itemId
    );
  } catch (notifError) {
    console.error('Error sending offer rejected notification:', notifError);
    // Don't throw - notification failure shouldn't stop offer rejection
  }

  return sanitizeOffer(updatedOffer);
};

// Cancel Offer (Sender can cancel their own pending offer)
export const cancelOffer = async (
  offerId: string,
  userId: string
): Promise<IOfferResponse> => {
  // Find offer
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
  });

  if (!offer) {
    throw new NotFoundError('Offer not found');
  }

  // Verify user is the sender
  if (offer.fromUserId !== userId) {
    throw new ForbiddenError('Only the sender can cancel this offer');
  }

  // Verify offer is pending
  if (offer.status !== OfferStatus.pending) {
    throw new ValidationError('Only pending offers can be cancelled');
  }

  // Cancel offer
  const updatedOffer = await prisma.offer.update({
    where: { id: offerId },
    data: {
      status: OfferStatus.cancelled,
    },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          city: true,
          status: true,
        },
      },
      fromUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
      toUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
    },
  });

  return sanitizeOffer(updatedOffer);
};

// Delete Offer
export const deleteOffer = async (
  offerId: string,
  userId: string
): Promise<void> => {
  // Find offer
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
  });

  if (!offer) {
    throw new NotFoundError('Offer not found');
  }

  // Verify user is either sender or recipient
  if (offer.fromUserId !== userId && offer.toUserId !== userId) {
    throw new ForbiddenError('You do not have permission to delete this offer');
  }

  // Delete offer
  await prisma.offer.delete({
    where: { id: offerId },
  });
};

// Get Offer by ID
export const getOfferById = async (
  offerId: string,
  userId: string
): Promise<IOfferResponse> => {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          city: true,
          status: true,
        },
      },
      fromUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
      toUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          ratingAvg: true,
          reputationScore: true,
        },
      },
    },
  });

  if (!offer) {
    throw new NotFoundError('Offer not found');
  }

  // Verify user is either sender or recipient
  if (offer.fromUserId !== userId && offer.toUserId !== userId) {
    throw new ForbiddenError('You do not have permission to view this offer');
  }

  return sanitizeOffer(offer);
};
