import { Response, Request } from 'express';
import { sendSuccess, sendError, successResponse, errorResponse } from '../../src/common/utils/response.util';

// Mock the i18n utility
jest.mock('../../src/common/i18n/i18n.util', () => ({
  translate: jest.fn((key: string) => key), // Return key as-is for testing
  Locale: 'en',
}));

describe('Response Utility', () => {
  let mockResponse: Partial<Response>;
  let mockRequest: Partial<Request>;

  beforeEach(() => {
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      req: {} as Request,
    };
    mockRequest = {
      method: 'GET',
      path: '/test',
    };
  });

  describe('sendSuccess', () => {
    it('should send success response with data', () => {
      const data = { id: '123', name: 'Test' };
      sendSuccess(mockResponse as Response, data, 200);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data,
          timestamp: expect.any(String),
        })
      );
    });

    it('should send success response with message and custom status code', () => {
      const data = { id: '123' };
      sendSuccess(mockResponse as Response, data, 'Operation successful', 201);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: expect.any(String),
          messageKey: 'Operation successful',
          data,
        })
      );
    });

    it('should send success response with pagination metadata', () => {
      const data = [{ id: '1' }, { id: '2' }];
      const meta = {
        currentPage: 1,
        pageSize: 10,
        totalItems: 2,
        totalPages: 1,
      };

      sendSuccess(mockResponse as Response, data, 'success.items_fetched', 200, meta);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data,
          meta,
        })
      );
    });

    it('should handle backward compatibility with old API', () => {
      const data = { test: 'data' };
      sendSuccess(mockResponse as Response, data, 201);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data,
        })
      );
    });
  });

  describe('sendError', () => {
    it('should send error response with code and message', () => {
      sendError(
        mockResponse as Response,
        'VALIDATION_ERROR',
        'Validation failed',
        400
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            messageKey: 'Validation failed',
            timestamp: expect.any(String),
          }),
        })
      );
    });

    it('should send error response with details', () => {
      const details = { field: 'email', reason: 'Invalid format' };
      sendError(
        mockResponse as Response,
        'VALIDATION_ERROR',
        'Validation failed',
        400,
        details
      );

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            details,
          }),
        })
      );
    });

    it('should include request path when request is provided', () => {
      sendError(
        mockResponse as Response,
        'NOT_FOUND',
        'Resource not found',
        404,
        undefined,
        mockRequest as Request
      );

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            path: 'GET /test',
          }),
        })
      );
    });

    it('should default to 500 status code', () => {
      sendError(
        mockResponse as Response,
        'INTERNAL_ERROR',
        'Internal server error'
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
    });
  });

  describe('successResponse', () => {
    it('should be an alias for sendSuccess', () => {
      const data = { test: 'data' };
      successResponse(mockResponse as Response, data, 'Success', 200);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data,
        })
      );
    });
  });

  describe('errorResponse', () => {
    it('should be an alias for sendError', () => {
      errorResponse(
        mockResponse as Response,
        'ERROR_CODE',
        'Error message',
        400
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'ERROR_CODE',
          }),
        })
      );
    });
  });
});
