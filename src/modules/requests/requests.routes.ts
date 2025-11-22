import { Router } from 'express';
import * as requestController from './requests.controller';
import { authenticate } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import {
  createRequestSchema,
  updateRequestSchema,
  requestIdParamSchema,
  getRequestsQuerySchema,
} from './requests.validators';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';

const router = Router();

/**
 * @route   POST /api/requests
 * @desc    Create a new request
 * @access  Private (Authenticated users)
 */
router.post(
  '/',
  rateLimiter,
  authenticate,
  validate(createRequestSchema),
  requestController.createRequestController
);

/**
 * @route   GET /api/requests
 * @desc    Get all requests with filters
 * @access  Public
 */
router.get(
  '/',
  rateLimiter,
  validate(getRequestsQuerySchema),
  requestController.getRequestsController
);

/**
 * @route   GET /api/requests/my
 * @desc    Get user's own requests
 * @access  Private (Authenticated users)
 */
router.get(
  '/my',
  rateLimiter,
  authenticate,
  validate(getRequestsQuerySchema),
  requestController.getMyRequestsController
);

/**
 * @route   GET /api/requests/:id
 * @desc    Get single request by ID
 * @access  Public
 */
router.get(
  '/:id',
  rateLimiter,
  validate(requestIdParamSchema),
  requestController.getRequestByIdController
);

/**
 * @route   PATCH /api/requests/:id
 * @desc    Update a request (owner only)
 * @access  Private (Authenticated users)
 */
router.patch(
  '/:id',
  rateLimiter,
  authenticate,
  validate(updateRequestSchema),
  requestController.updateRequestController
);

/**
 * @route   DELETE /api/requests/:id
 * @desc    Delete a request (owner only)
 * @access  Private (Authenticated users)
 */
router.delete(
  '/:id',
  rateLimiter,
  authenticate,
  validate(requestIdParamSchema),
  requestController.deleteRequestController
);

/**
 * @route   POST /api/requests/:id/close
 * @desc    Close a request (owner only)
 * @access  Private (Authenticated users)
 */
router.post(
  '/:id/close',
  rateLimiter,
  authenticate,
  validate(requestIdParamSchema),
  requestController.closeRequestController
);

/**
 * @route   GET /api/requests/:id/matches
 * @desc    Get matching items for a request (owner only)
 * @access  Private (Authenticated users)
 */
router.get(
  '/:id/matches',
  rateLimiter,
  authenticate,
  validate(requestIdParamSchema),
  requestController.getMatchesController
);

export default router;
