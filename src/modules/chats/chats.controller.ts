import { Request, Response, NextFunction } from 'express';
import * as chatService from './chats.service';
import { IAuthenticatedRequest } from '../../common/types/auth.types';

/**
 * Create or get chat for an item
 */
export const createChatController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { itemId } = req.body;
    const userId = req.user!.userId;

    const chat = await chatService.createOrGetChat({
      itemId,
      buyerId: userId,
    });

    res.status(200).json({
      success: true,
      data: chat,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get chat by ID
 */
export const getChatByIdController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    if (!req.user?.userId || !id) {
      throw new Error('Unauthorized or invalid parameters');
    }
    const userId = req.user.userId;

    const chat = await chatService.getChatById(id, userId);

    res.status(200).json({
      success: true,
      data: chat,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all chats for authenticated user
 */
export const getUserChatsController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;

    const result = await chatService.getUserChats({
      userId,
      page,
      limit,
      search,
    });

    res.status(200).json({
      success: true,
      data: result.chats,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send a message in a chat
 */
export const sendMessageController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { chatId, body, type, imageUrl } = req.body;
    const userId = req.user!.userId;

    const result = await chatService.sendMessage({
      chatId,
      senderId: userId,
      body,
      type,
      imageUrl,
    });

    res.status(201).json({
      success: true,
      data: result.message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get messages for a chat
 */
export const getChatMessagesController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { chatId } = req.params;
    if (!req.user?.userId || !chatId) {
      throw new Error('Unauthorized or invalid parameters');
    }
    const userId = req.user.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const before = req.query.before as string;

    const result = await chatService.getChatMessages({
      chatId,
      userId,
      page,
      limit,
      before,
    });

    res.status(200).json({
      success: true,
      data: result.messages,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark messages as read
 */
export const markMessagesReadController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { chatId } = req.params;
    if (!req.user?.userId || !chatId) {
      throw new Error('Unauthorized or invalid parameters');
    }
    const userId = req.user.userId;

    const result = await chatService.markMessagesAsRead(chatId, userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a message
 */
export const deleteMessageController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { messageId } = req.params;
    if (!req.user?.userId || !messageId) {
      throw new Error('Unauthorized or invalid parameters');
    }
    const userId = req.user.userId;

    const message = await chatService.deleteMessage(messageId, userId);

    res.status(200).json({
      success: true,
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Edit a message
 */
export const editMessageController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { messageId } = req.params;
    const { body } = req.body;
    if (!req.user?.userId || !messageId) {
      throw new Error('Unauthorized or invalid parameters');
    }
    const userId = req.user.userId;

    const message = await chatService.editMessage(messageId, userId, body);

    res.status(200).json({
      success: true,
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get unread count for user
 */
export const getUnreadCountController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    const result = await chatService.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
