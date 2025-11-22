import { Router } from 'express';
import * as notificationsController from './notifications.controller';
import { authenticate } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  getNotificationsSchema,
  markAsReadSchema,
  deleteNotificationSchema,
} from './notifications.validators';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/notifications
 * @desc    Get user's notifications with pagination
 * @access  Private
 */
router.get(
  '/',
  rateLimiter,
  validate(getNotificationsSchema),
  notificationsController.getUserNotifications
);

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notifications count
 * @access  Private
 */
router.get(
  '/unread-count',
  rateLimiter,
  notificationsController.getUnreadCount
);

/**
 * @route   PATCH /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.patch(
  '/read-all',
  rateLimiter,
  notificationsController.markAllAsRead
);

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark specific notification as read
 * @access  Private
 */
router.patch(
  '/:id/read',
  rateLimiter,
  validate(markAsReadSchema),
  notificationsController.markAsRead
);

/**
 * @route   DELETE /api/notifications/read
 * @desc    Delete all read notifications
 * @access  Private
 */
router.delete(
  '/read',
  rateLimiter,
  notificationsController.deleteAllRead
);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete specific notification
 * @access  Private
 */
router.delete(
  '/:id',
  rateLimiter,
  validate(deleteNotificationSchema),
  notificationsController.deleteNotification
);

export default router;
