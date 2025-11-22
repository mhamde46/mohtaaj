import { Server, Socket } from 'socket.io';
import logger from '../config/logger.config';
import { AuthenticatedSocket } from '../common/middleware/socket.auth.middleware';
import * as chatService from '../modules/chats/chats.service';
import { socketMessageSchema, typingEventSchema } from '../modules/chats/chats.validators';
import { ZodError } from 'zod';

// Store online users: userId -> Set of socket IDs
const onlineUsers = new Map<string, Set<string>>();

// Store user chat rooms: userId -> Set of chatIds they're subscribed to
const userChatRooms = new Map<string, Set<string>>();

/**
 * Get all socket IDs for a user
 */
const getUserSockets = (userId: string): string[] => {
  return Array.from(onlineUsers.get(userId) || []);
};

/**
 * Check if user is online
 */
export const isUserOnline = (userId: string): boolean => {
  return onlineUsers.has(userId) && onlineUsers.get(userId)!.size > 0;
};

/**
 * Initialize chat socket handlers
 */
export const initializeChatSocket = (io: Server) => {
  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;

    logger.info({ socketId: socket.id, userId }, 'User connected to chat');

    // Add user to online users
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);

    // Initialize user chat rooms
    if (!userChatRooms.has(userId)) {
      userChatRooms.set(userId, new Set());
    }

    // Notify user they're connected
    socket.emit('connected', {
      userId,
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });

    /**
     * Join a chat room
     */
    socket.on('join_chat', async (data: { chatId: string }) => {
      try {
        const { chatId } = data;

        // Verify user has access to this chat
        const chat = await chatService.getChatById(chatId, userId);

        if (!chat) {
          socket.emit('error', { message: 'Chat not found or access denied' });
          return;
        }

        // Join the room
        socket.join(`chat:${chatId}`);
        userChatRooms.get(userId)?.add(chatId);

        logger.info({ userId, chatId, socketId: socket.id }, 'User joined chat room');

        socket.emit('joined_chat', {
          chatId,
          timestamp: new Date().toISOString(),
        });

        // Notify other participant that user is online
        const otherUserId = chat.buyerId === userId ? chat.sellerId : chat.buyerId;
        const otherUserSockets = getUserSockets(otherUserId);

        otherUserSockets.forEach((socketId) => {
          io.to(socketId).emit('user_online', {
            userId,
            chatId,
            timestamp: new Date().toISOString(),
          });
        });
      } catch (error) {
        logger.error({ error, userId, socketId: socket.id }, 'Error joining chat');
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    /**
     * Leave a chat room
     */
    socket.on('leave_chat', (data: { chatId: string }) => {
      const { chatId } = data;
      socket.leave(`chat:${chatId}`);
      userChatRooms.get(userId)?.delete(chatId);

      logger.info({ userId, chatId, socketId: socket.id }, 'User left chat room');

      socket.emit('left_chat', {
        chatId,
        timestamp: new Date().toISOString(),
      });
    });

    /**
     * Send a message (real-time)
     */
    socket.on('send_message', async (data: unknown) => {
      try {
        // Validate input
        const validatedData = socketMessageSchema.parse(data);
        const { chatId, body, type, imageUrl } = validatedData;

        // Send message via service
        const result = await chatService.sendMessage({
          chatId,
          senderId: userId,
          body,
          type,
          imageUrl: imageUrl || undefined,
        });

        const { message, recipientId } = result;

        logger.info(
          { userId, chatId, messageId: message.id },
          'Message sent via socket'
        );

        // Emit to sender (confirmation)
        socket.emit('message_sent', {
          message,
          timestamp: new Date().toISOString(),
        });

        // Emit to all clients in the chat room (including sender on other devices)
        io.to(`chat:${chatId}`).emit('new_message', {
          message,
          timestamp: new Date().toISOString(),
        });

        // If recipient is online but not in the chat room, send notification
        const recipientSockets = getUserSockets(recipientId);
        const recipientChatRooms = userChatRooms.get(recipientId) || new Set();

        if (recipientSockets.length > 0 && !recipientChatRooms.has(chatId)) {
          recipientSockets.forEach((socketId) => {
            io.to(socketId).emit('new_message_notification', {
              chatId,
              message: {
                id: message.id,
                body: message.body,
                type: message.type,
                sender: message.sender,
              },
              timestamp: new Date().toISOString(),
            });
          });
        }
      } catch (error) {
        if (error instanceof ZodError) {
          socket.emit('error', {
            message: 'Invalid message data',
            errors: error.errors,
          });
        } else {
          logger.error({ error, userId, socketId: socket.id }, 'Error sending message');
          socket.emit('error', { message: 'Failed to send message' });
        }
      }
    });

    /**
     * Typing indicator
     */
    socket.on('typing', async (data: unknown) => {
      try {
        const validatedData = typingEventSchema.parse(data);
        const { chatId, isTyping } = validatedData;

        // Verify user has access to this chat
        const chat = await chatService.getChatById(chatId, userId);

        if (!chat) {
          return;
        }

        // Broadcast to other users in the chat
        socket.to(`chat:${chatId}`).emit('user_typing', {
          userId,
          chatId,
          isTyping,
          timestamp: new Date().toISOString(),
        });

        logger.debug({ userId, chatId, isTyping }, 'Typing event');
      } catch (error) {
        // Silently fail for typing events
        logger.debug({ error, userId }, 'Invalid typing event');
      }
    });

    /**
     * Mark messages as read (real-time)
     */
    socket.on('mark_read', async (data: { chatId: string }) => {
      try {
        const { chatId } = data;

        await chatService.markMessagesAsRead(chatId, userId);

        // Notify sender that messages were read
        socket.to(`chat:${chatId}`).emit('messages_read', {
          chatId,
          readBy: userId,
          timestamp: new Date().toISOString(),
        });

        socket.emit('marked_read', {
          chatId,
          timestamp: new Date().toISOString(),
        });

        logger.info({ userId, chatId }, 'Messages marked as read via socket');
      } catch (error) {
        logger.error({ error, userId, socketId: socket.id }, 'Error marking messages as read');
        socket.emit('error', { message: 'Failed to mark messages as read' });
      }
    });

    /**
     * Get online status of users
     */
    socket.on('check_online', (data: { userIds: string[] }) => {
      try {
        const { userIds } = data;
        const onlineStatuses = userIds.map((uid) => ({
          userId: uid,
          isOnline: isUserOnline(uid),
        }));

        socket.emit('online_statuses', {
          statuses: onlineStatuses,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        logger.error({ error, userId }, 'Error checking online status');
      }
    });

    /**
     * Handle disconnection
     */
    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id, userId }, 'User disconnected from chat');

      // Remove socket from user's socket set
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          // Notify all chats that user is offline
          const chatRooms = userChatRooms.get(userId) || new Set();
          chatRooms.forEach((chatId) => {
            io.to(`chat:${chatId}`).emit('user_offline', {
              userId,
              chatId,
              timestamp: new Date().toISOString(),
            });
          });

          userChatRooms.delete(userId);
        }
      }
    });
  });

  logger.info('Chat socket handlers initialized');
};

/**
 * Emit event to specific user
 */
export const emitToUser = (io: Server, userId: string, event: string, data: any) => {
  const sockets = getUserSockets(userId);
  sockets.forEach((socketId) => {
    io.to(socketId).emit(event, data);
  });
};

/**
 * Emit event to specific chat room
 */
export const emitToChat = (io: Server, chatId: string, event: string, data: any) => {
  io.to(`chat:${chatId}`).emit(event, data);
};
