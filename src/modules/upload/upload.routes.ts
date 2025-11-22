import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth.middleware';
import { uploadSingle, uploadMultiple } from '../../common/middleware/upload.middleware';
import { asyncHandler } from '../../common/utils/async-handler.util';
import * as uploadController from './upload.controller';

const router = Router();

router.post(
  '/image',
  authenticate,
  uploadSingle,
  asyncHandler(uploadController.uploadImageController)
);

router.post(
  '/images',
  authenticate,
  uploadMultiple,
  asyncHandler(uploadController.uploadMultipleImagesController)
);

export default router;
