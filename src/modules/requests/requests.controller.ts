import { Response } from 'express';
import * as requestService from './requests.service';
import { asyncHandler } from '../../common/utils/async-handler.util';
import { sendSuccess } from '../../common/utils/response.util';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { CreateRequestInput, UpdateRequestInput, GetRequestsQuery } from './requests.validators';
import { RequestStatus } from '@prisma/client';

// Create Request
export const createRequestController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const data: CreateRequestInput = req.body;

    const request = await requestService.createRequest(userId, data);

    sendSuccess(
      res,
      {
        request,
        message: 'Request created successfully',
      },
      201
    );
  }
);

// Get Requests
export const getRequestsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    // Parse query parameters
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const categoryId = req.query.categoryId as string | undefined;
    const city = req.query.city as string | undefined;
    const status = req.query.status as RequestStatus | undefined;
    const search = req.query.search as string | undefined;

    const filters: any = {};
    if (categoryId) filters.categoryId = categoryId;
    if (city) filters.city = city;
    if (status) filters.status = status;
    if (search) filters.search = search;

    const result = await requestService.getRequests(page, limit, filters);

    sendSuccess(res, result, 200);
  }
);

// Get Request by ID
export const getRequestByIdController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;

    if (!id) {
      throw new Error('Request ID is required');
    }

    const request = await requestService.getRequestById(id);

    sendSuccess(res, { request }, 200);
  }
);

// Update Request
export const updateRequestController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Request ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const data: UpdateRequestInput = req.body;

    const request = await requestService.updateRequest(id, userId, data);

    sendSuccess(
      res,
      {
        request,
        message: 'Request updated successfully',
      },
      200
    );
  }
);

// Delete Request
export const deleteRequestController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Request ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    await requestService.deleteRequest(id, userId);

    sendSuccess(
      res,
      {
        message: 'Request deleted successfully',
      },
      200
    );
  }
);

// Close Request
export const closeRequestController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Request ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const request = await requestService.closeRequest(id, userId);

    sendSuccess(
      res,
      {
        request,
        message: 'Request closed successfully',
      },
      200
    );
  }
);

// Get Matches for Request
export const getMatchesController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) {
      throw new Error('Request ID is required');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    const matches = await requestService.findMatches(id, userId, limit);

    sendSuccess(
      res,
      {
        matches,
        count: matches.length,
      },
      200
    );
  }
);

// Get My Requests
export const getMyRequestsController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID is required');
    }

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const status = req.query.status as RequestStatus | undefined;

    const result = await requestService.getUserRequests(userId, page, limit, status);

    sendSuccess(res, result, 200);
  }
);
