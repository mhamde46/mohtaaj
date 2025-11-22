import { Request, Response, NextFunction } from 'express';
import { isValidLocale, Locale } from '../i18n/i18n.util';

// Extend Express Request to include locale
declare global {
  namespace Express {
    interface Request {
      locale?: Locale;
    }
  }
}

export interface ILocalizedRequest extends Request {
  locale: Locale;
}

/**
 * Language detection middleware
 * Detects language from:
 * 1. Query parameter (?lang=ar)
 * 2. Request header (Accept-Language)
 * 3. Default to 'en'
 */
export const languageMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  // Check query parameter first
  const queryLang = req.query.lang as string;
  if (queryLang && isValidLocale(queryLang)) {
    req.locale = queryLang;
    return next();
  }

  // Check Accept-Language header
  const acceptLanguage = req.headers['accept-language'];
  if (acceptLanguage) {
    // Parse the Accept-Language header (e.g., "ar,en;q=0.9")
    const preferredLang = acceptLanguage.split(',')[0]?.split('-')[0]?.trim();
    if (preferredLang && isValidLocale(preferredLang)) {
      req.locale = preferredLang;
      return next();
    }
  }

  // Default to English
  req.locale = 'ar';
  next();
};
