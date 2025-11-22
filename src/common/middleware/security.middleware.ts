import { Request, Response, NextFunction } from 'express';
import { BadRequestError } from '../types/error.types';

/**
 * Sanitize user input to prevent XSS attacks
 * Removes potentially dangerous characters from strings
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const sanitize = (obj: any): any => {
    if (typeof obj === 'string') {
      // Remove potential XSS patterns
      return obj
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitize);
    }
    if (obj !== null && typeof obj === 'object') {
      const sanitized: any = {};
      for (const key in obj) {
        sanitized[key] = sanitize(obj[key]);
      }
      return sanitized;
    }
    return obj;
  };

  if (req.body) {
    req.body = sanitize(req.body);
  }
  if (req.query) {
    req.query = sanitize(req.query);
  }
  if (req.params) {
    req.params = sanitize(req.params);
  }

  next();
};

/**
 * Prevent parameter pollution attacks
 * Ensures query parameters are not arrays when they shouldn't be
 */
export const preventParameterPollution = (req: Request, res: Response, next: NextFunction) => {
  const checkParams = (obj: any) => {
    for (const key in obj) {
      if (Array.isArray(obj[key]) && obj[key].length > 1) {
        // Allow specific parameters to be arrays
        const allowedArrayParams = ['categoryId', 'status', 'tags'];
        if (!allowedArrayParams.includes(key)) {
          // Take only the first value for non-allowed array params
          obj[key] = obj[key][0];
        }
      }
    }
  };

  if (req.query) {
    checkParams(req.query);
  }

  next();
};

/**
 * Validate Content-Type header for POST/PUT/PATCH requests
 * Prevents content type confusion attacks
 */
export const validateContentType = (req: Request, res: Response, next: NextFunction) => {
  const methods = ['POST', 'PUT', 'PATCH'];

  if (methods.includes(req.method)) {
    const contentType = req.headers['content-type'];

    if (!contentType) {
      return next(new BadRequestError('Content-Type header is required'));
    }

    // Allow application/json and multipart/form-data (for file uploads)
    const validTypes = ['application/json', 'multipart/form-data', 'application/x-www-form-urlencoded'];
    const isValid = validTypes.some(type => contentType.includes(type));

    if (!isValid) {
      return next(new BadRequestError('Invalid Content-Type. Expected application/json or multipart/form-data'));
    }
  }

  next();
};

/**
 * Add security headers to responses
 */
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Remove powered-by header
  res.removeHeader('X-Powered-By');

  // Add additional security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  next();
};

/**
 * Detect and block suspicious patterns in requests
 */
export const detectSuspiciousActivity = (req: Request, res: Response, next: NextFunction) => {
  const suspiciousPatterns = [
    /(\%27)|(\')|(\-\-)|(\%23)|(#)/i, // SQL injection patterns
    /((\%3C)|<)((\%2F)|\/)*[a-z0-9\%]+((\%3E)|>)/i, // XSS patterns
    /\.\.\//i, // Path traversal
    /eval\(|exec\(|system\(/i, // Code injection
  ];

  const checkString = (str: string): boolean => {
    return suspiciousPatterns.some(pattern => pattern.test(str));
  };

  const checkObject = (obj: any): boolean => {
    if (typeof obj === 'string') {
      return checkString(obj);
    }
    if (Array.isArray(obj)) {
      return obj.some(checkObject);
    }
    if (obj !== null && typeof obj === 'object') {
      return Object.values(obj).some(checkObject);
    }
    return false;
  };

  // Check URL
  if (checkString(req.url)) {
    return next(new BadRequestError('Suspicious activity detected in URL'));
  }

  // Check query parameters
  if (req.query && checkObject(req.query)) {
    return next(new BadRequestError('Suspicious activity detected in query parameters'));
  }

  // Check body (be careful with this as it might trigger false positives)
  // Only check if body exists and is not a file upload
  if (req.body && !req.headers['content-type']?.includes('multipart/form-data')) {
    if (checkObject(req.body)) {
      console.warn('Potential suspicious activity detected in request body:', {
        ip: req.ip,
        url: req.url,
        body: JSON.stringify(req.body).substring(0, 200),
      });
      // Log but don't block - might be legitimate data
    }
  }

  next();
};
