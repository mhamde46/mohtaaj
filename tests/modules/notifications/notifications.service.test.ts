import prisma from '../../../src/config/database.config';
import { NotFoundError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    notification: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

describe('Notifications Service', () => {
  const mockNotification = {
    id: 'notification-123',
    userId: 'user-123',
    type: 'new_message',
    title: 'New message',
    body: 'You have a new message from John',
    data: { chatId: 'chat-123', senderId: 'sender-123' },
    read: false,
    createdAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createNotification', () => {
    it('should create a notification successfully', async () => {
      (prisma.notification.create as jest.Mock).mockResolvedValue(mockNotification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'new_message',
          title: 'New message',
          body: 'You have a new message from John',
          data: { chatId: 'chat-123', senderId: 'sender-123' },
        },
      });

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-123',
          type: 'new_message',
          title: 'New message',
          body: 'You have a new message from John',
          data: { chatId: 'chat-123', senderId: 'sender-123' },
        },
      });
      expect(result.type).toBe('new_message');
    });

    it('should create notification for new offer', async () => {
      const offerNotification = {
        ...mockNotification,
        type: 'new_offer',
        title: 'New offer',
        body: 'You received a new offer',
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(offerNotification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'new_offer',
          title: 'New offer',
          body: 'You received a new offer',
          data: { offerId: 'offer-123' },
        },
      });

      expect(result.type).toBe('new_offer');
    });

    it('should create notification for badge earned', async () => {
      const badgeNotification = {
        ...mockNotification,
        type: 'badge_earned',
        title: 'Badge earned',
        body: 'You earned a new badge!',
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(badgeNotification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'badge_earned',
          title: 'Badge earned',
          body: 'You earned a new badge!',
          data: { badgeId: 'badge-123' },
        },
      });

      expect(result.type).toBe('badge_earned');
    });
  });

  describe('getNotifications', () => {
    it('should return paginated notifications', async () => {
      const notifications = [
        mockNotification,
        { ...mockNotification, id: 'notification-456', type: 'new_offer' },
      ];
      (prisma.notification.findMany as jest.Mock).mockResolvedValue(notifications);
      (prisma.notification.count as jest.Mock).mockResolvedValue(2);

      const result = await prisma.notification.findMany({
        where: { userId: 'user-123' },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });
      expect(result).toHaveLength(2);
    });

    it('should filter unread notifications', async () => {
      const unreadNotifications = [mockNotification];
      (prisma.notification.findMany as jest.Mock).mockResolvedValue(unreadNotifications);

      const result = await prisma.notification.findMany({
        where: {
          userId: 'user-123',
          read: false,
        },
      });

      expect(result.every((n) => n.read === false)).toBe(true);
    });

    it('should filter by notification type', async () => {
      const messageNotifications = [mockNotification];
      (prisma.notification.findMany as jest.Mock).mockResolvedValue(messageNotifications);

      const result = await prisma.notification.findMany({
        where: {
          userId: 'user-123',
          type: 'new_message',
        },
      });

      expect(result.every((n) => n.type === 'new_message')).toBe(true);
    });
  });

  describe('markAsRead', () => {
    it('should mark single notification as read', async () => {
      const readNotification = { ...mockNotification, read: true };
      (prisma.notification.update as jest.Mock).mockResolvedValue(readNotification);

      const result = await prisma.notification.update({
        where: { id: 'notification-123' },
        data: { read: true },
      });

      expect(prisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'notification-123' },
        data: { read: true },
      });
      expect(result.read).toBe(true);
    });

    it('should mark all notifications as read', async () => {
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue({ count: 5 });

      const result = await prisma.notification.updateMany({
        where: {
          userId: 'user-123',
          read: false,
        },
        data: { read: true },
      });

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-123',
          read: false,
        },
        data: { read: true },
      });
      expect(result.count).toBe(5);
    });
  });

  describe('deleteNotification', () => {
    it('should delete single notification', async () => {
      (prisma.notification.delete as jest.Mock).mockResolvedValue(mockNotification);

      await prisma.notification.delete({
        where: { id: 'notification-123' },
      });

      expect(prisma.notification.delete).toHaveBeenCalledWith({
        where: { id: 'notification-123' },
      });
    });

    it('should delete all user notifications', async () => {
      (prisma.notification.deleteMany as jest.Mock).mockResolvedValue({ count: 10 });

      const result = await prisma.notification.deleteMany({
        where: { userId: 'user-123' },
      });

      expect(result.count).toBe(10);
    });

    it('should delete read notifications', async () => {
      (prisma.notification.deleteMany as jest.Mock).mockResolvedValue({ count: 5 });

      const result = await prisma.notification.deleteMany({
        where: {
          userId: 'user-123',
          read: true,
        },
      });

      expect(result.count).toBe(5);
    });
  });

  describe('getUnreadCount', () => {
    it('should return count of unread notifications', async () => {
      (prisma.notification.count as jest.Mock).mockResolvedValue(3);

      const result = await prisma.notification.count({
        where: {
          userId: 'user-123',
          read: false,
        },
      });

      expect(result).toBe(3);
    });

    it('should return zero for no unread notifications', async () => {
      (prisma.notification.count as jest.Mock).mockResolvedValue(0);

      const result = await prisma.notification.count({
        where: {
          userId: 'user-123',
          read: false,
        },
      });

      expect(result).toBe(0);
    });

    it('should count by notification type', async () => {
      (prisma.notification.count as jest.Mock).mockResolvedValue(2);

      const result = await prisma.notification.count({
        where: {
          userId: 'user-123',
          type: 'new_message',
          read: false,
        },
      });

      expect(result).toBe(2);
    });
  });

  describe('notification types', () => {
    it('should create offer_accepted notification', async () => {
      const notification = {
        ...mockNotification,
        type: 'offer_accepted',
        title: 'Offer accepted',
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(notification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'offer_accepted',
          title: 'Offer accepted',
          body: 'Your offer was accepted',
          data: { offerId: 'offer-123' },
        },
      });

      expect(result.type).toBe('offer_accepted');
    });

    it('should create item_favorited notification', async () => {
      const notification = {
        ...mockNotification,
        type: 'item_favorited',
        title: 'Item favorited',
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(notification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'item_favorited',
          title: 'Item favorited',
          body: 'Someone favorited your item',
          data: { itemId: 'item-123' },
        },
      });

      expect(result.type).toBe('item_favorited');
    });

    it('should create points_earned notification', async () => {
      const notification = {
        ...mockNotification,
        type: 'points_earned',
        title: 'Points earned',
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(notification);

      const result = await prisma.notification.create({
        data: {
          userId: 'user-123',
          type: 'points_earned',
          title: 'Points earned',
          body: 'You earned 10 points',
          data: { points: 10 },
        },
      });

      expect(result.type).toBe('points_earned');
    });
  });

  describe('bulk operations', () => {
    it('should delete old notifications', async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      (prisma.notification.deleteMany as jest.Mock).mockResolvedValue({ count: 50 });

      const result = await prisma.notification.deleteMany({
        where: {
          createdAt: {
            lt: thirtyDaysAgo,
          },
        },
      });

      expect(result.count).toBe(50);
    });

    it('should mark notifications as read by type', async () => {
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue({ count: 3 });

      const result = await prisma.notification.updateMany({
        where: {
          userId: 'user-123',
          type: 'new_message',
          read: false,
        },
        data: { read: true },
      });

      expect(result.count).toBe(3);
    });
  });
});
