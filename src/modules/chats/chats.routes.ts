import { Router } from 'express';
import * as chatController from './chats.controller';
import { authenticate } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  createChatSchema,
  getChatByIdSchema,
  getChatsQuerySchema,
  sendMessageSchema,
  getMessagesSchema,
  markMessagesReadSchema,
  deleteMessageSchema,
  editMessageSchema,
} from './chats.validators';

const router = Router();

/**
 * @route   POST /api/chats
 * @desc    Create or get chat for an item
 * @access  Private (Authenticated users)
 */
router.post(
  '/',
  rateLimiter,
  authenticate,
  validate(createChatSchema),
  chatController.createChatController
);

/**
 * @route   GET /api/chats
 * @desc    Get all chats for authenticated user
 * @access  Private (Authenticated users)
 */
router.get(
  '/',
  rateLimiter,
  authenticate,
  validate(getChatsQuerySchema),
  chatController.getUserChatsController
);

/**
 * @route   GET /api/chats/unread-count
 * @desc    Get total unread messages count for user
 * @access  Private (Authenticated users)
 */
router.get(
  '/unread-count',
  rateLimiter,
  authenticate,
  chatController.getUnreadCountController
);

/**
 * @route   GET /api/chats/:id
 * @desc    Get chat by ID
 * @access  Private (Authenticated users - participants only)
 */
router.get(
  '/:id',
  rateLimiter,
  authenticate,
  validate(getChatByIdSchema),
  chatController.getChatByIdController
);

/**
 * @route   POST /api/chats/messages
 * @desc    Send a message in a chat
 * @access  Private (Authenticated users)
 */
router.post(
  '/messages',
  rateLimiter,
  authenticate,
  validate(sendMessageSchema),
  chatController.sendMessageController
);

/**
 * @route   GET /api/chats/:chatId/messages
 * @desc    Get messages for a chat
 * @access  Private (Authenticated users - participants only)
 */
router.get(
  '/:chatId/messages',
  rateLimiter,
  authenticate,
  validate(getMessagesSchema),
  chatController.getChatMessagesController
);

/**
 * @route   POST /api/chats/:chatId/read
 * @desc    Mark all messages in chat as read
 * @access  Private (Authenticated users - participants only)
 */
router.post(
  '/:chatId/read',
  rateLimiter,
  authenticate,
  validate(markMessagesReadSchema),
  chatController.markMessagesReadController
);

/**
 * @route   DELETE /api/chats/messages/:messageId
 * @desc    Delete a message (soft delete)
 * @access  Private (Authenticated users - sender only)
 */
router.delete(
  '/messages/:messageId',
  rateLimiter,
  authenticate,
  validate(deleteMessageSchema),
  chatController.deleteMessageController
);

/**
 * @route   PATCH /api/chats/messages/:messageId
 * @desc    Edit a message (within 15 minutes)
 * @access  Private (Authenticated users - sender only)
 */
router.patch(
  '/messages/:messageId',
  rateLimiter,
  authenticate,
  validate(editMessageSchema),
  chatController.editMessageController
);

export default router;
