import { Response, NextFunction } from 'express';
import { IAuthenticatedRequest } from '../../common/types/auth.types';
import { sendSuccess } from '../../common/utils/response.util';
import { ValidationError } from '../../common/types/error.types';
import { uploadImage, uploadMultipleImages } from '../../common/utils/upload.util';

export const uploadImageController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file) {
      throw new ValidationError('No image file provided');
    }

    const folder = (req.body.folder as string) || 'general';
    const result = await uploadImage(req.file, folder);

    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
};

export const uploadMultipleImagesController = async (
  req: IAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      throw new ValidationError('No image files provided');
    }

    const folder = (req.body.folder as string) || 'general';
    const results = await uploadMultipleImages(req.files, folder);

    sendSuccess(res, { images: results }, 201);
  } catch (error) {
    next(error);
  }
};
