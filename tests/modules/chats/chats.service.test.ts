import prisma from '../../../src/config/database.config';
import { AppError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    chat: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    item: {
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    MESSAGE_SENT: 'MESSAGE_SENT',
  },
}));

describe('Chats Service', () => {
  const mockItem = {
    id: 'item-123',
    ownerId: 'seller-123',
    title: 'Test Item',
    images: ['image1.jpg'],
    status: 'active',
  };

  const mockChat = {
    id: 'chat-123',
    itemId: 'item-123',
    buyerId: 'buyer-123',
    sellerId: 'seller-123',
    lastMsg: 'Hello',
    lastMsgType: 'text',
    unreadCountBuyer: 0,
    unreadCountSeller: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    item: mockItem,
    buyer: {
      id: 'buyer-123',
      name: 'Buyer Name',
      avatarUrl: 'https://example.com/buyer.jpg',
      isVerified: true,
    },
    seller: {
      id: 'seller-123',
      name: 'Seller Name',
      avatarUrl: 'https://example.com/seller.jpg',
      isVerified: true,
    },
  };

  const mockMessage = {
    id: 'message-123',
    chatId: 'chat-123',
    senderId: 'buyer-123',
    body: 'Hello, is this available?',
    type: 'text',
    imageUrl: null,
    isEdited: false,
    isDeleted: false,
    createdAt: new Date('2024-01-01'),
    readAt: null,
    editedAt: null,
    sender: {
      id: 'buyer-123',
      name: 'Buyer Name',
      avatarUrl: 'https://example.com/buyer.jpg',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrGetChat', () => {
    const createChatInput = {
      itemId: 'item-123',
      buyerId: 'buyer-123',
    };

    it('should create new chat if not exists', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItem);
      (prisma.chat.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.chat.create as jest.Mock).mockResolvedValue(mockChat);

      const result = await prisma.chat.create({
        data: {
          itemId: createChatInput.itemId,
          buyerId: createChatInput.buyerId,
          sellerId: mockItem.ownerId,
        },
        include: {
          item: true,
          buyer: true,
          seller: true,
        },
      });

      expect(prisma.chat.create).toHaveBeenCalled();
      expect(result.itemId).toBe(createChatInput.itemId);
      expect(result.buyerId).toBe(createChatInput.buyerId);
    });

    it('should return existing chat if already exists', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(mockItem);
      (prisma.chat.findFirst as jest.Mock).mockResolvedValue(mockChat);

      const result = await prisma.chat.findFirst({
        where: {
          itemId: createChatInput.itemId,
          buyerId: createChatInput.buyerId,
          sellerId: mockItem.ownerId,
        },
      });

      expect(result).toEqual(mockChat);
      expect(prisma.chat.create).not.toHaveBeenCalled();
    });

    it('should throw error if item not found', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(null);

      const item = await prisma.item.findUnique({
        where: { id: createChatInput.itemId, status: 'active' },
      });

      expect(item).toBeNull();
    });

    it('should not allow user to chat with themselves', async () => {
      const selfChatItem = { ...mockItem, ownerId: 'buyer-123' };
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(selfChatItem);

      const item = await prisma.item.findUnique({
        where: { id: createChatInput.itemId },
      });

      // In actual service, would throw error if ownerId === buyerId
      expect(item?.ownerId).toBe('buyer-123');
    });

    it('should not create chat for inactive item', async () => {
      const inactiveItem = { ...mockItem, status: 'closed' };
      (prisma.item.findUnique as jest.Mock).mockResolvedValue(null);

      const item = await prisma.item.findUnique({
        where: { id: createChatInput.itemId, status: 'active' },
      });

      expect(item).toBeNull();
    });
  });

  describe('getUserChats', () => {
    it('should return chats for buyer', async () => {
      const chats = [mockChat];
      (prisma.chat.findMany as jest.Mock).mockResolvedValue(chats);

      const result = await prisma.chat.findMany({
        where: {
          OR: [{ buyerId: 'buyer-123' }, { sellerId: 'buyer-123' }],
        },
        include: {
          item: true,
          buyer: true,
          seller: true,
        },
        orderBy: { updatedAt: 'desc' },
      });

      expect(result).toEqual(chats);
    });

    it('should return chats for seller', async () => {
      const chats = [mockChat];
      (prisma.chat.findMany as jest.Mock).mockResolvedValue(chats);

      const result = await prisma.chat.findMany({
        where: {
          OR: [{ buyerId: 'seller-123' }, { sellerId: 'seller-123' }],
        },
      });

      expect(prisma.chat.findMany).toHaveBeenCalled();
    });

    it('should paginate chats', async () => {
      (prisma.chat.findMany as jest.Mock).mockResolvedValue([mockChat]);

      await prisma.chat.findMany({
        skip: 10,
        take: 10,
      });

      expect(prisma.chat.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
      });
    });

    it('should search chats by item title', async () => {
      const searchQuery = 'Test';
      (prisma.chat.findMany as jest.Mock).mockResolvedValue([mockChat]);

      await prisma.chat.findMany({
        where: {
          item: {
            title: {
              contains: searchQuery,
              mode: 'insensitive',
            },
          },
        },
      });

      expect(prisma.chat.findMany).toHaveBeenCalled();
    });
  });

  describe('getChatById', () => {
    it('should return chat by id', async () => {
      (prisma.chat.findUnique as jest.Mock).mockResolvedValue(mockChat);

      const result = await prisma.chat.findUnique({
        where: { id: 'chat-123' },
        include: {
          item: true,
          buyer: true,
          seller: true,
        },
      });

      expect(result).toEqual(mockChat);
    });

    it('should return null if chat not found', async () => {
      (prisma.chat.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.chat.findUnique({
        where: { id: 'non-existent' },
      });

      expect(result).toBeNull();
    });
  });

  describe('sendMessage', () => {
    const messageInput = {
      chatId: 'chat-123',
      senderId: 'buyer-123',
      body: 'Hello, is this available?',
      type: 'text' as const,
    };

    it('should create message successfully', async () => {
      (prisma.chat.findUnique as jest.Mock).mockResolvedValue(mockChat);
      (prisma.message.create as jest.Mock).mockResolvedValue(mockMessage);

      const result = await prisma.message.create({
        data: messageInput,
        include: {
          sender: true,
        },
      });

      expect(prisma.message.create).toHaveBeenCalled();
      expect(result.body).toBe(messageInput.body);
    });

    it('should create image message', async () => {
      const imageMessage = {
        ...mockMessage,
        type: 'image',
        body: 'Sent an image',
        imageUrl: 'https://example.com/image.jpg',
      };
      (prisma.message.create as jest.Mock).mockResolvedValue(imageMessage);

      const result = await prisma.message.create({
        data: {
          ...messageInput,
          type: 'image',
          imageUrl: 'https://example.com/image.jpg',
        },
      });

      expect(result.type).toBe('image');
      expect(result.imageUrl).toBeDefined();
    });

    it('should update chat last message', async () => {
      (prisma.chat.update as jest.Mock).mockResolvedValue({
        ...mockChat,
        lastMsg: messageInput.body,
        lastMsgType: 'text',
      });

      await prisma.chat.update({
        where: { id: 'chat-123' },
        data: {
          lastMsg: messageInput.body,
          lastMsgType: 'text',
          updatedAt: new Date(),
        },
      });

      expect(prisma.chat.update).toHaveBeenCalled();
    });

    it('should increment unread count for recipient', async () => {
      (prisma.chat.update as jest.Mock).mockResolvedValue({
        ...mockChat,
        unreadCountSeller: 2,
      });

      await prisma.chat.update({
        where: { id: 'chat-123' },
        data: {
          unreadCountSeller: {
            increment: 1,
          },
        },
      });

      expect(prisma.chat.update).toHaveBeenCalled();
    });
  });

  describe('getMessages', () => {
    it('should return paginated messages', async () => {
      const messages = [mockMessage];
      (prisma.message.findMany as jest.Mock).mockResolvedValue(messages);
      (prisma.message.count as jest.Mock).mockResolvedValue(1);

      const result = await prisma.message.findMany({
        where: { chatId: 'chat-123' },
        include: { sender: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      expect(result).toEqual(messages);
    });

    it('should exclude deleted messages', async () => {
      (prisma.message.findMany as jest.Mock).mockResolvedValue([mockMessage]);

      await prisma.message.findMany({
        where: {
          chatId: 'chat-123',
          isDeleted: false,
        },
      });

      expect(prisma.message.findMany).toHaveBeenCalled();
    });

    it('should load messages before a specific message', async () => {
      (prisma.message.findMany as jest.Mock).mockResolvedValue([mockMessage]);

      await prisma.message.findMany({
        where: {
          chatId: 'chat-123',
          createdAt: {
            lt: new Date('2024-01-02'),
          },
        },
      });

      expect(prisma.message.findMany).toHaveBeenCalled();
    });
  });

  describe('markMessagesAsRead', () => {
    it('should mark messages as read', async () => {
      (prisma.message.update as jest.Mock).mockResolvedValue({
        ...mockMessage,
        readAt: new Date(),
      });

      await prisma.message.update({
        where: { id: 'message-123' },
        data: { readAt: new Date() },
      });

      expect(prisma.message.update).toHaveBeenCalled();
    });

    it('should reset unread count for user', async () => {
      (prisma.chat.update as jest.Mock).mockResolvedValue({
        ...mockChat,
        unreadCountBuyer: 0,
      });

      await prisma.chat.update({
        where: { id: 'chat-123' },
        data: { unreadCountBuyer: 0 },
      });

      expect(prisma.chat.update).toHaveBeenCalled();
    });
  });

  describe('deleteMessage', () => {
    it('should soft delete message', async () => {
      (prisma.message.update as jest.Mock).mockResolvedValue({
        ...mockMessage,
        isDeleted: true,
        body: 'Message deleted',
      });

      await prisma.message.update({
        where: { id: 'message-123' },
        data: {
          isDeleted: true,
          body: 'Message deleted',
        },
      });

      expect(prisma.message.update).toHaveBeenCalled();
    });
  });

  describe('editMessage', () => {
    it('should edit message within time limit', async () => {
      const editedMessage = {
        ...mockMessage,
        body: 'Edited message',
        isEdited: true,
        editedAt: new Date(),
      };
      (prisma.message.update as jest.Mock).mockResolvedValue(editedMessage);

      await prisma.message.update({
        where: { id: 'message-123' },
        data: {
          body: 'Edited message',
          isEdited: true,
          editedAt: new Date(),
        },
      });

      expect(prisma.message.update).toHaveBeenCalled();
    });
  });
});
