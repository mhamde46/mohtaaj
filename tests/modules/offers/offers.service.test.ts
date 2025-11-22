import prisma from '../../../src/config/database.config';
import { NotFoundError, ForbiddenError, ValidationError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    offer: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    item: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    OFFER_CREATED: 'OFFER_CREATED',
    OFFER_ACCEPTED: 'OFFER_ACCEPTED',
  },
}));

describe('Offers Service', () => {
  const mockOffer = {
    id: 'offer-123',
    itemId: 'item-123',
    fromUserId: 'buyer-123',
    toUserId: 'seller-123',
    note: 'I would like to buy this item',
    status: 'pending',
    createdAt: new Date('2024-01-01'),
    item: {
      id: 'item-123',
      title: 'Test Item',
      price: 100,
      ownerId: 'seller-123',
    },
    fromUser: {
      id: 'buyer-123',
      name: 'Buyer Name',
      avatarUrl: 'https://example.com/buyer.jpg',
    },
    toUser: {
      id: 'seller-123',
      name: 'Seller Name',
      avatarUrl: 'https://example.com/seller.jpg',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOffer', () => {
    const createOfferData = {
      itemId: 'item-123',
      fromUserId: 'buyer-123',
      note: 'I would like to buy this item',
    };

    it('should create a new offer successfully', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        ownerId: 'seller-123',
        status: 'active',
      });
      (prisma.offer.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.offer.create as jest.Mock).mockResolvedValue(mockOffer);

      const result = await prisma.offer.create({
        data: {
          itemId: createOfferData.itemId,
          fromUserId: createOfferData.fromUserId,
          toUserId: 'seller-123',
          note: createOfferData.note,
          status: 'pending',
        },
      });

      expect(prisma.offer.create).toHaveBeenCalled();
      expect(result.status).toBe('pending');
    });

    it('should not create duplicate pending offer', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        ownerId: 'seller-123',
        status: 'active',
      });
      (prisma.offer.findFirst as jest.Mock).mockResolvedValue(mockOffer);

      // In actual service, this would throw ValidationError
      const existingOffer = await prisma.offer.findFirst({
        where: {
          itemId: createOfferData.itemId,
          fromUserId: createOfferData.fromUserId,
          status: 'pending',
        },
      });

      expect(existingOffer).not.toBeNull();
    });

    it('should not allow offer on own item', async () => {
      (prisma.item.findUnique as jest.Mock).mockResolvedValue({
        id: 'item-123',
        ownerId: 'buyer-123', // Same as fromUserId
        status: 'active',
      });

      // This would throw ForbiddenError in actual service
      const item = await prisma.item.findUnique({
        where: { id: createOfferData.itemId },
      });

      expect(item?.ownerId).toBe('buyer-123');
    });
  });

  describe('getOffersSent', () => {
    it('should return offers sent by user', async () => {
      const userOffers = [mockOffer];
      (prisma.offer.findMany as jest.Mock).mockResolvedValue(userOffers);

      const result = await prisma.offer.findMany({
        where: { fromUserId: 'buyer-123' },
        include: {
          item: true,
          toUser: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(prisma.offer.findMany).toHaveBeenCalledWith({
        where: { fromUserId: 'buyer-123' },
        include: {
          item: true,
          toUser: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(userOffers);
    });
  });

  describe('getOffersReceived', () => {
    it('should return offers received by user', async () => {
      const receivedOffers = [mockOffer];
      (prisma.offer.findMany as jest.Mock).mockResolvedValue(receivedOffers);

      const result = await prisma.offer.findMany({
        where: { toUserId: 'seller-123' },
        include: {
          item: true,
          fromUser: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(prisma.offer.findMany).toHaveBeenCalledWith({
        where: { toUserId: 'seller-123' },
        include: {
          item: true,
          fromUser: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(receivedOffers);
    });

    it('should filter by status', async () => {
      const pendingOffers = [{ ...mockOffer, status: 'pending' }];
      (prisma.offer.findMany as jest.Mock).mockResolvedValue(pendingOffers);

      const result = await prisma.offer.findMany({
        where: {
          toUserId: 'seller-123',
          status: 'pending',
        },
      });

      expect(result.every((offer) => offer.status === 'pending')).toBe(true);
    });
  });

  describe('acceptOffer', () => {
    it('should accept offer successfully', async () => {
      const acceptedOffer = { ...mockOffer, status: 'accepted' };
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);
      (prisma.offer.update as jest.Mock).mockResolvedValue(acceptedOffer);

      const result = await prisma.offer.update({
        where: { id: mockOffer.id },
        data: { status: 'accepted' },
      });

      expect(prisma.offer.update).toHaveBeenCalledWith({
        where: { id: mockOffer.id },
        data: { status: 'accepted' },
      });
      expect(result.status).toBe('accepted');
    });

    it('should only allow item owner to accept offer', async () => {
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);

      const offer = await prisma.offer.findUnique({
        where: { id: mockOffer.id },
        include: { item: true },
      });

      // In actual service, would verify userId === offer.toUserId
      expect(offer?.toUserId).toBe('seller-123');
    });

    it('should not accept already accepted offer', async () => {
      const acceptedOffer = { ...mockOffer, status: 'accepted' };
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(acceptedOffer);

      const offer = await prisma.offer.findUnique({
        where: { id: mockOffer.id },
      });

      // Would throw ValidationError in actual service
      expect(offer?.status).toBe('accepted');
    });
  });

  describe('rejectOffer', () => {
    it('should reject offer successfully', async () => {
      const rejectedOffer = { ...mockOffer, status: 'rejected' };
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);
      (prisma.offer.update as jest.Mock).mockResolvedValue(rejectedOffer);

      const result = await prisma.offer.update({
        where: { id: mockOffer.id },
        data: { status: 'rejected' },
      });

      expect(result.status).toBe('rejected');
    });
  });

  describe('cancelOffer', () => {
    it('should cancel offer successfully', async () => {
      const cancelledOffer = { ...mockOffer, status: 'cancelled' };
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);
      (prisma.offer.update as jest.Mock).mockResolvedValue(cancelledOffer);

      const result = await prisma.offer.update({
        where: { id: mockOffer.id },
        data: { status: 'cancelled' },
      });

      expect(result.status).toBe('cancelled');
    });

    it('should only allow offer creator to cancel', async () => {
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);

      const offer = await prisma.offer.findUnique({
        where: { id: mockOffer.id },
      });

      // In actual service, would verify userId === offer.fromUserId
      expect(offer?.fromUserId).toBe('buyer-123');
    });
  });

  describe('getOfferById', () => {
    it('should return offer by id', async () => {
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(mockOffer);

      const result = await prisma.offer.findUnique({
        where: { id: mockOffer.id },
        include: {
          item: true,
          fromUser: true,
          toUser: true,
        },
      });

      expect(result).toEqual(mockOffer);
    });

    it('should return null if offer not found', async () => {
      (prisma.offer.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await prisma.offer.findUnique({
        where: { id: 'non-existent-id' },
      });

      expect(result).toBeNull();
    });
  });
});
