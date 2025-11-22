import { Response } from 'express';
import * as offerService from './offers.service';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { CreateOfferInput, GetOffersQuery } from './offers.validators';
import { OfferStatus } from '@prisma/client';

// Create Offer
export const createOfferController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const data: CreateOfferInput = req.body;

    const offer = await offerService.createOffer(userId, data);

    sendSuccess(
      res,
      {
        offer,
        message: 'Offer created successfully',
      },
      201
    );
  }
);

// Get Received Offers
export const getReceivedOffersController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    // Parse query parameters
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as OfferStatus | undefined;

    const result = await offerService.getReceivedOffers(
      userId,
      page,
      limit,
      status
    );

    sendSuccess(res, result, 200);
  }
);

// Get Sent Offers
export const getSentOffersController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    // Parse query parameters
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as OfferStatus | undefined;

    const result = await offerService.getSentOffers(
      userId,
      page,
      limit,
      status
    );

    sendSuccess(res, result, 200);
  }
);

// Accept Offer
export const acceptOfferController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Offer ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const offer = await offerService.acceptOffer(id, userId);

    sendSuccess(
      res,
      {
        offer,
        message: 'Offer accepted successfully. Both users have been awarded 30 reputation points.',
      },
      200
    );
  }
);

// Reject Offer
export const rejectOfferController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Offer ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const offer = await offerService.rejectOffer(id, userId);

    sendSuccess(
      res,
      {
        offer,
        message: 'Offer rejected successfully',
      },
      200
    );
  }
);

// Cancel Offer
export const cancelOfferController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Offer ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const offer = await offerService.cancelOffer(id, userId);

    sendSuccess(
      res,
      {
        offer,
        message: 'Offer cancelled successfully',
      },
      200
    );
  }
);

// Delete Offer
export const deleteOfferController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Offer ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    await offerService.deleteOffer(id, userId);

    sendSuccess(
      res,
      {
        message: 'Offer deleted successfully',
      },
      200
    );
  }
);

// Get Offer by ID
export const getOfferByIdController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Offer ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const offer = await offerService.getOfferById(id, userId);

    sendSuccess(res, { offer }, 200);
  }
);
