import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth.middleware';
import * as challengesController from './challenges.controller';

const router = Router();

// Public routes
router.get('/', challengesController.getActiveChallenges);

// Protected routes
router.get(
  '/my-progress',
  authenticate,
  challengesController.getMyProgress
);

export default router;
