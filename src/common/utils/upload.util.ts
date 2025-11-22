import { cloudinary } from '../../config/storage.config';
import { ValidationError } from '../types/error.types';
import type { UploadApiResponse } from 'cloudinary';

interface UploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  size: number;
}

export const uploadImage = async (
  file: Express.Multer.File,
  folder: string = 'general'
): Promise<UploadResult> => {
  try {
    // Upload buffer to Cloudinary
    const result: UploadApiResponse = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
          transformation: [
            { quality: 'auto' },
            { fetch_format: 'auto' }
          ]
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result as UploadApiResponse);
        }
      );

      uploadStream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      size: result.bytes,
    };
  } catch (error) {
    throw new ValidationError(
      `Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const uploadMultipleImages = async (
  files: Express.Multer.File[],
  folder: string = 'general'
): Promise<UploadResult[]> => {
  try {
    const uploadPromises = files.map((file) => uploadImage(file, folder));
    return await Promise.all(uploadPromises);
  } catch (error) {
    throw new ValidationError(
      `Failed to upload images: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const deleteImage = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    throw new ValidationError(
      `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const deleteMultipleImages = async (publicIds: string[]): Promise<void> => {
  try {
    await cloudinary.api.delete_resources(publicIds);
  } catch (error) {
    throw new ValidationError(
      `Failed to delete images: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};