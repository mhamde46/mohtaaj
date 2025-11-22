import { NotificationType } from '@prisma/client';
import prisma from '../../config/database.config';
import {
  NotFoundError,
  ValidationError,
} from '../../common/types/error.types';
import { translate, Locale } from '../../common/i18n/i18n.util';

// Notification Response Interface
export interface INotificationResponse {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: any;
  read: boolean;
  createdAt: Date;
}

/**
 * Translate notification based on user's locale
 */
export const translateNotification = (
  notification: any,
  locale: Locale = 'ar'
): INotificationResponse => {
  // Ensure data is an object (Prisma might return JSON as string)
  const notificationData = typeof notification.data === 'string'
    ? JSON.parse(notification.data)
    : notification.data;

  const translatedTitle = translate(notification.title, locale, notificationData);
  const translatedBody = translate(notification.body, locale, notificationData);

  return {
    ...notification,
    title: translatedTitle,
    body: translatedBody,
  };
};

// Paginated Notifications Response
export interface IPaginatedNotificationsResponse {
  notifications: INotificationResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    unreadCount: number;
  };
}

/**
 * Create a new notification
 */
export const createNotification = async (data: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: any;
}): Promise<INotificationResponse> => {
  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: data.userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const notification = await prisma.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      body: data.body,
      data: data.data || null,
      read: false,
    },
  });

  return notification;
};

/**
 * Get user's notifications with pagination
 */
export const getUserNotifications = async (
  userId: string,
  options: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  } = {}
): Promise<IPaginatedNotificationsResponse> => {
  const page = options.page || 1;
  const limit = options.limit || 20;
  const skip = (page - 1) * limit;

  const where: any = {
    userId,
  };

  if (options.unreadOnly) {
    where.read = false;
  }

  // Fetch notifications and counts
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: {
        userId,
        read: false,
      },
    }),
  ]);

  return {
    notifications,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      unreadCount,
    },
  };
};

/**
 * Get unread count for user
 */
export const getUnreadCount = async (userId: string): Promise<number> => {
  return await prisma.notification.count({
    where: {
      userId,
      read: false,
    },
  });
};

/**
 * Mark notification as read
 */
export const markAsRead = async (
  notificationId: string,
  userId: string
): Promise<INotificationResponse> => {
  // Verify notification exists and belongs to user
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new NotFoundError('Notification not found');
  }

  if (notification.userId !== userId) {
    throw new ValidationError('You can only mark your own notifications as read');
  }

  const updatedNotification = await prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });

  return updatedNotification;
};

/**
 * Mark all notifications as read for a user
 */
export const markAllAsRead = async (userId: string): Promise<number> => {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      read: false,
    },
    data: {
      read: true,
    },
  });

  return result.count;
};

/**
 * Delete a notification
 */
export const deleteNotification = async (
  notificationId: string,
  userId: string
): Promise<void> => {
  // Verify notification exists and belongs to user
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new NotFoundError('Notification not found');
  }

  if (notification.userId !== userId) {
    throw new ValidationError('You can only delete your own notifications');
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });
};

/**
 * Delete all read notifications for a user
 */
export const deleteAllRead = async (userId: string): Promise<number> => {
  const result = await prisma.notification.deleteMany({
    where: {
      userId,
      read: true,
    },
  });

  return result.count;
};

// ============= NOTIFICATION HELPERS =============

/**
 * Send new message notification
 */
export const sendNewMessageNotification = async (
  userId: string,
  senderName: string,
  messagePreview: string,
  chatId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.new_message,
    title: 'New message from {{senderName}}',
    body: messagePreview.substring(0, 100),
    data: {
      chatId,
      senderName,
    },
  });
};

/**
 * Send new offer notification
 */
export const sendNewOfferNotification = async (
  userId: string,
  itemTitle: string,
  fromUserName: string,
  offerId: string,
  itemId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.new_offer,
    title: 'New offer on your item',
    body: '{{fromUserName}} wants to exchange for your item: {{itemTitle}}',
    data: {
      offerId,
      itemId,
      fromUserName,
      itemTitle,
    },
  });
};

/**
 * Send offer accepted notification
 */
export const sendOfferAcceptedNotification = async (
  userId: string,
  itemTitle: string,
  offerId: string,
  itemId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.offer_accepted,
    title: 'Your offer was accepted!',
    body: 'Your offer for {{itemTitle}} has been accepted',
    data: {
      offerId,
      itemId,
      itemTitle,
    },
  });
};

/**
 * Send offer rejected notification
 */
export const sendOfferRejectedNotification = async (
  userId: string,
  itemTitle: string,
  offerId: string,
  itemId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.offer_rejected,
    title: 'Offer rejected',
    body: 'Your offer for {{itemTitle}} was rejected',
    data: {
      offerId,
      itemId,
      itemTitle,
    },
  });
};

/**
 * Send item favorited notification
 */
export const sendItemFavoritedNotification = async (
  userId: string,
  userName: string,
  itemTitle: string,
  itemId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.item_favorited,
    title: 'Someone favorited your item',
    body: '{{userName}} added {{itemTitle}} to their favorites',
    data: {
      itemId,
      userName,
      itemTitle,
    },
  });
};

/**
 * Send new rating notification
 */
export const sendNewRatingNotification = async (
  userId: string,
  raterName: string,
  rating: number,
  ratingId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.new_rating,
    title: 'New rating received',
    body: '{{raterName}} rated you {{rating}} stars',
    data: {
      ratingId,
      rating,
      raterName,
    },
  });
};

/**
 * Send badge earned notification
 */
export const sendBadgeEarnedNotification = async (
  userId: string,
  badgeName: string,
  badgeDescription: string,
  badgeId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.badge_earned,
    title: 'New badge earned!',
    body: 'You earned the {{badgeName}} badge: {{badgeDescription}}',
    data: {
      badgeId,
      badgeName,
      badgeDescription,
    },
  });
};

/**
 * Send request fulfilled notification
 */
export const sendRequestFulfilledNotification = async (
  userId: string,
  itemTitle: string,
  requestId: string,
  itemId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.request_fulfilled,
    title: 'Your request has been fulfilled!',
    body: 'Someone posted {{itemTitle}} that matches your request',
    data: {
      requestId,
      itemId,
      itemTitle,
    },
  });
};

/**
 * Send challenge completed notification
 */
export const sendChallengeCompletedNotification = async (
  userId: string,
  challengeTitle: string,
  rewardPoints: number,
  challengeId: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.challenge_completed,
    title: 'Challenge completed!',
    body: 'You completed {{challengeTitle}} and earned {{rewardPoints}} points!',
    data: {
      challengeId,
      challengeTitle,
      rewardPoints,
    },
  });
};

/**
 * Send points earned notification
 */
export const sendPointsEarnedNotification = async (
  userId: string,
  points: number,
  reason: string,
  eventType?: string
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.points_earned,
    title: 'You earned {{points}} points!',
    body: reason,
    data: {
      points,
      reason,
      eventType,
    },
  });
};

/**
 * Send system notification
 */
export const sendSystemNotification = async (
  userId: string,
  title: string,
  body: string,
  data?: any
): Promise<INotificationResponse> => {
  return await createNotification({
    userId,
    type: NotificationType.system,
    title,
    body,
    data,
  });
};
