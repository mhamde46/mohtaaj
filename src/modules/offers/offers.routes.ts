import { Router } from 'express';
import * as offerController from './offers.controller';
import { authenticate, checkSuspension } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import {
  createOfferSchema,
  offerIdParamSchema,
  getOffersQuerySchema,
} from './offers.validators';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';

const router = Router();

/**
 * @route   POST /api/offers
 * @desc    Create a new offer
 * @access  Private (Authenticated users, not suspended)
 */
router.post(
  '/',
  rateLimiter,
  authenticate,
  checkSuspension,
  validate(createOfferSchema),
  offerController.createOfferController
);

/**
 * @route   GET /api/offers/received
 * @desc    Get received offers (offers where user is recipient)
 * @access  Private (Authenticated users)
 */
router.get(
  '/received',
  rateLimiter,
  authenticate,
  validate(getOffersQuerySchema),
  offerController.getReceivedOffersController
);

/**
 * @route   GET /api/offers/sent
 * @desc    Get sent offers (offers where user is sender)
 * @access  Private (Authenticated users)
 */
router.get(
  '/sent',
  rateLimiter,
  authenticate,
  validate(getOffersQuerySchema),
  offerController.getSentOffersController
);

/**
 * @route   GET /api/offers/:id
 * @desc    Get single offer by ID
 * @access  Private (Authenticated users - sender or recipient only)
 */
router.get(
  '/:id',
  rateLimiter,
  authenticate,
  validate(offerIdParamSchema),
  offerController.getOfferByIdController
);

/**
 * @route   PATCH /api/offers/:id/accept
 * @desc    Accept an offer (recipient only)
 * @access  Private (Authenticated users)
 */
router.patch(
  '/:id/accept',
  rateLimiter,
  authenticate,
  validate(offerIdParamSchema),
  offerController.acceptOfferController
);

/**
 * @route   PATCH /api/offers/:id/reject
 * @desc    Reject an offer (recipient only)
 * @access  Private (Authenticated users)
 */
router.patch(
  '/:id/reject',
  rateLimiter,
  authenticate,
  validate(offerIdParamSchema),
  offerController.rejectOfferController
);

/**
 * @route   PATCH /api/offers/:id/cancel
 * @desc    Cancel an offer (sender only)
 * @access  Private (Authenticated users)
 */
router.patch(
  '/:id/cancel',
  rateLimiter,
  authenticate,
  validate(offerIdParamSchema),
  offerController.cancelOfferController
);

/**
 * @route   DELETE /api/offers/:id
 * @desc    Delete an offer (sender or recipient)
 * @access  Private (Authenticated users)
 */
router.delete(
  '/:id',
  rateLimiter,
  authenticate,
  validate(offerIdParamSchema),
  offerController.deleteOfferController
);

export default router;
