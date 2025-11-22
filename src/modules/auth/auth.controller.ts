import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../common/utils/response.util';
import { asyncHandler } from '../../common/utils/async-handler.util';
import * as authService from './auth.service';
import {
  RegisterInput,
  LoginInput,
  RefreshTokenInput,
  ForgotPasswordInput,
  CheckResetCodeInput,
  ResetPasswordInput,
  SendVerificationCodeInput,
  VerifyEmailInput,
} from './auth.validators';
import { IAuthenticatedRequest } from '../../common/types/auth.types';

export const registerController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: RegisterInput = req.body;

    const result = await authService.register(data);

    sendSuccess(res, result, 201);
  }
);

export const loginController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: LoginInput = req.body;

    const result = await authService.login(data);

    sendSuccess(res, result);
  }
);

export const refreshController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { refreshToken }: RefreshTokenInput = req.body;

    const tokens = await authService.refreshTokens(refreshToken);

    sendSuccess(res, tokens);
  }
);

export const logoutController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const userId = req.user?.userId;
    const token = req.headers.authorization?.split(' ')[1];
    const refreshToken = req.body.refreshToken;

    if (!userId || !token) {
      throw new Error('Token or userId missing');
    }

    await authService.logout(userId, token, refreshToken);

    sendSuccess(res, {}, 'Logged out successfully', 200);
  }
);
export const forgotPasswordController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: ForgotPasswordInput = req.body;

    await authService.forgotPassword(data);

    sendSuccess(res, {}, 'Password reset code sent to your email', 200);
  }
);

export const checkResetCodeController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: CheckResetCodeInput = req.body;

    const result = await authService.checkResetCode(data);

    sendSuccess(res, {
      resetToken: result.resetToken,
      email: result.email,
      name: result.name,
    }, 'Code verified successfully', 200);
  }
);

export const resetPasswordController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: ResetPasswordInput = req.body;

    await authService.resetPassword(data);

    sendSuccess(res, {}, 'Password reset successfully', 200);
  }
);

export const sendVerificationCodeController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: SendVerificationCodeInput = req.body;

    await authService.sendVerificationCode(data);

    sendSuccess(res, {}, 'Verification code sent to your email', 200);
  }
);

export const verifyEmailController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data: VerifyEmailInput = req.body;

    await authService.verifyEmail(data);

    sendSuccess(res, {}, 'Email verified successfully', 200);
  }
);

export const getVerificationStatusController = asyncHandler(
  async (req: IAuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new Error('User ID not found');
    }

    const result = await authService.getVerificationStatus(userId);

    sendSuccess(res, result);
  }
);
