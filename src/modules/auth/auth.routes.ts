import { Router } from 'express';
import { validate } from '../../common/middleware/validation.middleware';
import { authRateLimiter, strictRateLimiter } from '../../common/middleware/rate-limit.middleware';
import * as authController from './auth.controller';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  checkResetCodeSchema,
  resetPasswordSchema,
  sendVerificationCodeSchema,
  verifyEmailSchema,
} from './auth.validators';
import {authenticate} from '../../common/middleware/auth.middleware';

const router = Router();

// Public routes with auth rate limiting (5 attempts per 15 minutes)
router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  authController.registerController
);

router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  authController.loginController
);

router.post(
  '/refresh',
  validate(refreshTokenSchema),
  authController.refreshController
);

// Logout requires authentication (middleware to be added later)
router.post(
  '/logout',
  authenticate,
  authController.logoutController
);

router.post(
  '/forgot-password',
  strictRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPasswordController
);

router.post(
  '/check-reset-code',
  strictRateLimiter,
  validate(checkResetCodeSchema),
  authController.checkResetCodeController
);

router.patch(
  '/reset-password',
  strictRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPasswordController
);

// Email verification routes
router.post(
  '/send-verification-code',
  strictRateLimiter,
  validate(sendVerificationCodeSchema),
  authController.sendVerificationCodeController
);

router.post(
  '/verify-email',
  strictRateLimiter,
  validate(verifyEmailSchema),
  authController.verifyEmailController
);

router.get(
  '/verification-status',
  authenticate,
  authController.getVerificationStatusController
);

export default router;
