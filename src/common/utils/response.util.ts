import { Response, Request } from 'express';
import { ISuccessResponse, IErrorResponse, IPaginationMeta } from '../types/response.types';
import { translate, Locale } from '../i18n/i18n.util';
import { ILocalizedRequest } from '../middleware/language.middleware';

/**
 * Send unified success response - Backward compatible overloads with i18n support
 */
export function sendSuccess<T>(res: Response, data: T, statusCode: number): Response<ISuccessResponse<T>>;
export function sendSuccess<T>(res: Response, data: T, message?: string, statusCode?: number, meta?: IPaginationMeta, params?: Record<string, string | number>): Response<ISuccessResponse<T>>;
export function sendSuccess<T>(
  res: Response,
  data: T,
  messageOrStatusCode?: string | number,
  statusCode: number = 200,
  meta?: IPaginationMeta,
  params?: Record<string, string | number>
): Response<ISuccessResponse<T>> {
  // Handle backward compatibility: sendSuccess(res, data, 200)
  const isOldAPI = typeof messageOrStatusCode === 'number';
  const finalStatusCode = isOldAPI ? messageOrStatusCode : statusCode;
  const messageKey = typeof messageOrStatusCode === 'string' ? messageOrStatusCode : undefined;

  // Get locale from request (if available)
  const req = res.req as ILocalizedRequest;
  const locale: Locale = req?.locale || 'en';

  // Translate message if provided
  const translatedMessage = messageKey ? translate(messageKey, locale, params) : undefined;

  return res.status(finalStatusCode).json({
    success: true,
    ...(messageKey && { message: translatedMessage, messageKey }),
    data,
    ...(meta && { meta }),
    timestamp: new Date().toISOString(),
  });
}

/**
 * Send unified error response with i18n support
 * @param res - Express response object
 * @param code - Error code (e.g., 'VALIDATION_ERROR')
 * @param messageKey - Message key for translation (English text)
 * @param statusCode - HTTP status code (default: 500)
 * @param details - Optional error details
 * @param req - Optional request object for path tracking
 * @param params - Optional parameters for message interpolation
 */
export const sendError = (
  res: Response,
  code: string,
  messageKey: string,
  statusCode: number = 500,
  details?: Record<string, unknown>,
  req?: Request,
  params?: Record<string, string | number>
): Response<IErrorResponse> => {
  // Get locale from request (if available)
  const localizedReq = req as ILocalizedRequest;
  const locale: Locale = localizedReq?.locale || 'en';

  // Translate message
  const translatedMessage = translate(messageKey, locale, params);

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: translatedMessage,
      messageKey,
      ...(details && { details }),
      ...(req && { path: `${req.method} ${req.path}` }),
      timestamp: new Date().toISOString(),
    },
  });
};

/**
 * Unified success response (recommended for all controllers)
 * Replaces both sendSuccess and successResponse
 */
export const successResponse = <T>(
  res: Response,
  data: T,
  messageKey?: string,
  statusCode: number = 200,
  meta?: IPaginationMeta,
  params?: Record<string, string | number>
): Response => {
  return sendSuccess(res, data, messageKey, statusCode, meta, params);
};

/**
 * Unified error response (recommended for all controllers)
 */
export const errorResponse = (
  res: Response,
  code: string,
  messageKey: string,
  statusCode: number = 500,
  details?: Record<string, unknown>,
  req?: Request,
  params?: Record<string, string | number>
): Response => {
  return sendError(res, code, messageKey, statusCode, details, req, params);
};
