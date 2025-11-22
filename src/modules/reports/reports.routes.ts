import { Router } from 'express';
import { authenticate, checkSuspension } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { rateLimiter } from '../../common/middleware/rate-limit.middleware';
import {
  createReportController,
  getMyReportsController,
} from './reports.controller';
import {
  createReportSchema,
  getMyReportsQuerySchema,
} from './reports.validators';

const router = Router();

// Create Report (Protected, not suspended)
router.post(
  '/',
  authenticate,
  checkSuspension,
  rateLimiter,
  validate(createReportSchema),
  createReportController
);

// Get My Reports (Protected)
router.get(
  '/my',
  authenticate,
  rateLimiter,
  validate(getMyReportsQuerySchema),
  getMyReportsController
);

export default router;
