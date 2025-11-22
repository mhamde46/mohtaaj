import { Request } from 'express';

export interface IJwtPayload {
  userId: string;
  role?: string;
  type: 'access' | 'refresh';
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface ITokensResponse {
  accessToken: string;
  refreshToken: string;
}

export interface IAuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}
