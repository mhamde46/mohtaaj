import { Request, Response, NextFunction } from 'express';
import * as notificationsService from './notifications.service';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { Locale } from '../../common/i18n/i18n.util';

/**
 * Get user's notifications with pagination
 * GET /api/notifications
 */
export const getUserNotifications = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const unreadOnly = req.query.unreadOnly === 'true';

    const result = await notificationsService.getUserNotifications(userId, {
      page,
      limit,
      unreadOnly,
    });

    // Translate notifications based on user's locale
    const locale: Locale = req.locale || 'ar';
    const translatedNotifications = result.notifications.map((notification) =>
      notificationsService.translateNotification(notification, locale)
    );

    res.status(200).json({
      success: true,
      data: translatedNotifications,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get unread notifications count
 * GET /api/notifications/unread-count
 */
export const getUnreadCount = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const count = await notificationsService.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      data: {
        unreadCount: count,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark notification as read
 * PATCH /api/notifications/:id/read
 */
export const markAsRead = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    const notificationId = req.params.id as string;

    const notification = await notificationsService.markAsRead(
      notificationId,
      userId
    );

    // Translate notification based on user's locale
    const locale: Locale = req.locale || 'ar';
    const translatedNotification = notificationsService.translateNotification(notification, locale);

    res.status(200).json({
      success: true,
      data: translatedNotification,
      message: 'Notification marked as read',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark all notifications as read
 * PATCH /api/notifications/read-all
 */
export const markAllAsRead = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const count = await notificationsService.markAllAsRead(userId);

    res.status(200).json({
      success: true,
      data: {
        markedCount: count,
      },
      message: `${count} notifications marked as read`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a notification
 * DELETE /api/notifications/:id
 */
export const deleteNotification = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    const notificationId = req.params.id as string;

    await notificationsService.deleteNotification(notificationId, userId);

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete all read notifications
 * DELETE /api/notifications/read
 */
export const deleteAllRead = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const count = await notificationsService.deleteAllRead(userId);

    res.status(200).json({
      success: true,
      data: {
        deletedCount: count,
      },
      message: `${count} read notifications deleted`,
    });
  } catch (error) {
    next(error);
  }
};
