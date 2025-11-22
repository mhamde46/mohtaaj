import prisma from '../../config/database.config';
import { AppError } from '../../common/types/error.types';
import { MessageType } from '@prisma/client';

interface CreateChatInput {
  itemId: string;
  buyerId: string;
}

interface SendMessageInput {
  chatId: string;
  senderId: string;
  body: string;
  type?: MessageType;
  imageUrl?: string | undefined;
}

interface GetMessagesInput {
  chatId: string;
  userId: string;
  page: number;
  limit: number;
  before?: string;
}

interface GetChatsInput {
  userId: string;
  page: number;
  limit: number;
  search?: string;
}

/**
 * Create or get existing chat for an item
 */
export const createOrGetChat = async (input: CreateChatInput) => {
  const { itemId, buyerId } = input;

  // Get the item to find the seller
  const item = await prisma.item.findUnique({
    where: { id: itemId, status: 'active' },
    select: { id: true, ownerId: true, title: true },
  });

  if (!item) {
    throw new AppError('Item not found or not active', 404);
  }

  // Check if user is trying to chat with themselves
  if (item.ownerId === buyerId) {
    throw new AppError('Cannot chat with yourself', 400);
  }

  // Check if chat already exists
  const existingChat = await prisma.chat.findFirst({
    where: {
      itemId,
      buyerId,
      sellerId: item.ownerId,
    },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          status: true,
        },
      },
      buyer: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
        },
      },
      seller: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
        },
      },
    },
  });

  if (existingChat) {
    return existingChat;
  }

  // Create new chat
  const newChat = await prisma.chat.create({
    data: {
      itemId,
      buyerId,
      sellerId: item.ownerId,
    },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          status: true,
        },
      },
      buyer: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
        },
      },
      seller: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
        },
      },
    },
  });

  return newChat;
};

/**
 * Get chat by ID
 */
export const getChatById = async (chatId: string, userId: string) => {
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      item: {
        select: {
          id: true,
          title: true,
          images: true,
          status: true,
        },
      },
      buyer: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
          lastActive: true,
        },
      },
      seller: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          isVerified: true,
          lastActive: true,
        },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  // Verify user is part of this chat
  if (chat.buyerId !== userId && chat.sellerId !== userId) {
    throw new AppError('Access denied', 403);
  }

  return chat;
};

/**
 * Get all chats for a user
 */
export const getUserChats = async (input: GetChatsInput) => {
  const { userId, page, limit, search } = input;

  const skip = (page - 1) * limit;

  const where = {
    OR: [{ buyerId: userId }, { sellerId: userId }],
    ...(search && {
      OR: [
        { lastMsg: { contains: search, mode: 'insensitive' as const } },
        { item: { title: { contains: search, mode: 'insensitive' as const } } },
      ],
    }),
  };

  const [chats, total] = await Promise.all([
    prisma.chat.findMany({
      where,
      include: {
        item: {
          select: {
            id: true,
            title: true,
            images: true,
            status: true,
          },
        },
        buyer: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            isVerified: true,
            lastActive: true,
          },
        },
        seller: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            isVerified: true,
            lastActive: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.chat.count({ where }),
  ]);

  // Add unread count for current user
  const chatsWithUnread = chats.map((chat) => ({
    ...chat,
    unreadCount: chat.buyerId === userId ? chat.unreadCountBuyer : chat.unreadCountSeller,
  }));

  return {
    chats: chatsWithUnread,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Send a message in a chat
 */
export const sendMessage = async (input: SendMessageInput) => {
  const { chatId, senderId, body, type = 'text', imageUrl } = input;

  // Verify chat exists and user is participant
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    select: { buyerId: true, sellerId: true },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.buyerId !== senderId && chat.sellerId !== senderId) {
    throw new AppError('Access denied', 403);
  }

  // Determine the recipient
  const isBuyer = chat.buyerId === senderId;
  const recipientId = isBuyer ? chat.sellerId : chat.buyerId;

  // Create message and update chat in a transaction
  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        chatId,
        senderId,
        body,
        type,
        ...(imageUrl && { imageUrl }),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.chat.update({
      where: { id: chatId },
      data: {
        lastMsg: body,
        lastMsgType: type,
        updatedAt: new Date(),
        // Increment unread count for the recipient
        ...(isBuyer
          ? { unreadCountSeller: { increment: 1 } }
          : { unreadCountBuyer: { increment: 1 } }),
      },
    }),
  ]);

  // Send notification to recipient about new message
  try {
    const { sendNewMessageNotification } = await import(
      '../notifications/notifications.service'
    );
    const messagePreview = type === 'text' ? body : '[Image]';
    await sendNewMessageNotification(
      recipientId,
      message.sender.name,
      messagePreview,
      chatId
    );
  } catch (notifError) {
    console.error('Error sending new message notification:', notifError);
    // Don't throw - notification failure shouldn't stop message sending
  }

  return { message, recipientId };
};

/**
 * Get messages for a chat
 */
export const getChatMessages = async (input: GetMessagesInput) => {
  const { chatId, userId, page, limit, before } = input;

  // Verify user is part of the chat
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    select: { buyerId: true, sellerId: true },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.buyerId !== userId && chat.sellerId !== userId) {
    throw new AppError('Access denied', 403);
  }

  const skip = (page - 1) * limit;

  const where = {
    chatId,
    isDeleted: false,
    ...(before && { createdAt: { lt: new Date(before) } }),
  };

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.message.count({ where }),
  ]);

  return {
    messages: messages.reverse(), // Reverse to show oldest first
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Mark messages as read
 */
export const markMessagesAsRead = async (chatId: string, userId: string) => {
  // Verify user is part of the chat
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    select: { id: true, buyerId: true, sellerId: true },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.buyerId !== userId && chat.sellerId !== userId) {
    throw new AppError('Access denied', 403);
  }

  const isBuyer = chat.buyerId === userId;

  // Mark all unread messages as read
  const [updatedMessages] = await prisma.$transaction([
    prisma.message.updateMany({
      where: {
        chatId,
        senderId: { not: userId },
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    }),
    prisma.chat.update({
      where: { id: chatId },
      data: isBuyer ? { unreadCountBuyer: 0 } : { unreadCountSeller: 0 },
    }),
  ]);

  return { count: updatedMessages.count };
};

/**
 * Delete a message (soft delete)
 */
export const deleteMessage = async (messageId: string, userId: string) => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: { id: true, senderId: true, chatId: true },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.senderId !== userId) {
    throw new AppError('Access denied - can only delete own messages', 403);
  }

  // Check if this is the last message in the chat
  const chat = await prisma.chat.findUnique({
    where: { id: message.chatId },
    select: {
      id: true,
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true },
      },
    },
  });

  const isLastMessage = chat?.messages[0]?.id === messageId;

  // Update message and optionally update chat's lastMsg
  const [deletedMessage] = await prisma.$transaction([
    prisma.message.update({
      where: { id: messageId },
      data: {
        isDeleted: true,
        body: 'This message has been deleted',
      },
    }),
    // Update chat's lastMsg if this is the last message
    ...(isLastMessage
      ? [
          prisma.chat.update({
            where: { id: message.chatId },
            data: { lastMsg: 'This message has been deleted' },
          }),
        ]
      : []),
  ]);

  return deletedMessage;
};

/**
 * Edit a message
 */
export const editMessage = async (messageId: string, userId: string, newBody: string) => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      senderId: true,
      createdAt: true,
      isDeleted: true,
      chatId: true,
    },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.senderId !== userId) {
    throw new AppError('Access denied - can only edit own messages', 403);
  }

  if (message.isDeleted) {
    throw new AppError('Cannot edit deleted message', 400);
  }

  // Only allow editing within 15 minutes
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  if (message.createdAt < fifteenMinutesAgo) {
    throw new AppError('Message can only be edited within 15 minutes', 400);
  }

  // Check if this is the last message in the chat
  const chat = await prisma.chat.findUnique({
    where: { id: message.chatId },
    select: {
      id: true,
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true },
      },
    },
  });

  const isLastMessage = chat?.messages[0]?.id === messageId;

  // Update message and optionally update chat's lastMsg
  const [editedMessage] = await prisma.$transaction([
    prisma.message.update({
      where: { id: messageId },
      data: {
        body: newBody,
        isEdited: true,
        editedAt: new Date(),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    }),
    // Update chat's lastMsg if this is the last message
    ...(isLastMessage
      ? [
          prisma.chat.update({
            where: { id: message.chatId },
            data: { lastMsg: newBody },
          }),
        ]
      : []),
  ]);

  return editedMessage;
};

/**
 * Get unread messages count for user
 */
export const getUnreadCount = async (userId: string) => {
  const chats = await prisma.chat.findMany({
    where: {
      OR: [{ buyerId: userId }, { sellerId: userId }],
    },
    select: {
      buyerId: true,
      sellerId: true,
      unreadCountBuyer: true,
      unreadCountSeller: true,
    },
  });

  const totalUnread = chats.reduce((total, chat) => {
    return total + (chat.buyerId === userId ? chat.unreadCountBuyer : chat.unreadCountSeller);
  }, 0);

  return { totalUnread };
};
