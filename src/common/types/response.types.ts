// Success Response with optional message and metadata
export interface ISuccessResponse<T = unknown> {
  success: true;
  message?: string;
  data: T;
  meta?: IPaginationMeta;
  timestamp?: string;
}

// Error Response with detailed information
export interface IErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp?: string;
    path?: string;
  };
}

export type IApiResponse<T = unknown> = ISuccessResponse<T> | IErrorResponse;

export interface IPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface IPaginatedResponse<T> {
  items: T[];
  meta: IPaginationMeta;
}
