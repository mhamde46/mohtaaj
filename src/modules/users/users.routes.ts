import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth.middleware';
import { validate } from '../../common/middleware/validation.middleware';
import { asyncHandler } from '../../common/utils/async-handler.util';
import * as userController from './users.controller';
import * as userValidators from './users.validators';

const router = Router();

router.get(
  '/top-users',
  asyncHandler(userController.getTopUsersController)
);

router.get(
  '/me',
  authenticate,
  asyncHandler(userController.getMeController)
);

router.patch(
  '/me',
  authenticate,
  validate(userValidators.updateProfileSchema),
  asyncHandler(userController.updateMeController)
);

router.patch(
  '/me/password',
  authenticate,
  validate(userValidators.changePasswordSchema),
  asyncHandler(userController.changePasswordController)
);

router.get(
  '/:id',
  validate(userValidators.getUserParamsSchema),
  asyncHandler(userController.getUserController)
);

router.get(
  '/:id/items',
  validate(userValidators.getUserItemsSchema),
  asyncHandler(userController.getUserItemsController)
);

router.get(
  '/:id/ratings',
  validate(userValidators.getUserRatingsSchema),
  asyncHandler(userController.getUserRatingsController)
);

router.post(
  '/:id/rate',
  authenticate,
  validate(userValidators.rateUserSchema),
  asyncHandler(userController.rateUserController)
);

export default router;
