import { z } from 'zod';

// Create or Get Chat Schema
export const createChatSchema = z.object({
  body: z.object({
    itemId: z.string().uuid({ message: 'Invalid item ID format' }),
  }),
});

// Get Chat by ID Schema
export const getChatByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid({ message: 'Invalid chat ID format' }),
  }),
});

// Get Chats Query Schema
export const getChatsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().default('1'),
    limit: z.string().optional().default('20'),
    search: z.string().optional(),
  }),
});

// Send Message Schema
export const sendMessageSchema = z.object({
  body: z.object({
    chatId: z.string().uuid({ message: 'Invalid chat ID format' }),
    body: z.string().min(1, { message: 'Message body is required' }).max(5000, { message: 'Message too long (max 5000 characters)' }),
    type: z.enum(['text', 'image', 'system']).optional().default('text'),
    imageUrl: z.string().url({ message: 'Invalid image URL' }).optional(),
  }),
});

// Get Messages Schema
export const getMessagesSchema = z.object({
  params: z.object({
    chatId: z.string().uuid({ message: 'Invalid chat ID format' }),
  }),
  query: z.object({
    page: z.string().optional().default('1'),
    limit: z.string().optional().default('50'),
    before: z.string().optional(), // ISO date string for pagination
  }),
});

// Mark Messages as Read Schema
export const markMessagesReadSchema = z.object({
  params: z.object({
    chatId: z.string().uuid({ message: 'Invalid chat ID format' }),
  }),
});

// Delete Message Schema
export const deleteMessageSchema = z.object({
  params: z.object({
    messageId: z.string().uuid({ message: 'Invalid message ID format' }),
  }),
});

// Edit Message Schema
export const editMessageSchema = z.object({
  params: z.object({
    messageId: z.string().uuid({ message: 'Invalid message ID format' }),
  }),
  body: z.object({
    body: z.string().min(1, { message: 'Message body is required' }).max(5000, { message: 'Message too long (max 5000 characters)' }),
  }),
});

// Typing Event Schema (for Socket.IO)
export const typingEventSchema = z.object({
  chatId: z.string().uuid({ message: 'Invalid chat ID format' }),
  isTyping: z.boolean(),
});

// Socket Message Schema (for Socket.IO real-time)
export const socketMessageSchema = z.object({
  chatId: z.string().uuid({ message: 'Invalid chat ID format' }),
  body: z.string().min(1).max(5000),
  type: z.enum(['text', 'image', 'system']).optional().default('text'),
  imageUrl: z.string().url().optional(),
});

export type CreateChatInput = z.infer<typeof createChatSchema>['body'];
export type GetChatByIdInput = z.infer<typeof getChatByIdSchema>['params'];
export type GetChatsQueryInput = z.infer<typeof getChatsQuerySchema>['query'];
export type SendMessageInput = z.infer<typeof sendMessageSchema>['body'];
export type GetMessagesInput = {
  params: z.infer<typeof getMessagesSchema>['params'];
  query: z.infer<typeof getMessagesSchema>['query'];
};
export type MarkMessagesReadInput = z.infer<typeof markMessagesReadSchema>['params'];
export type DeleteMessageInput = z.infer<typeof deleteMessageSchema>['params'];
export type EditMessageInput = {
  params: z.infer<typeof editMessageSchema>['params'];
  body: z.infer<typeof editMessageSchema>['body'];
};
export type TypingEventInput = z.infer<typeof typingEventSchema>;
export type SocketMessageInput = z.infer<typeof socketMessageSchema>;
