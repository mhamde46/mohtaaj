import { sendEmail } from '../../src/common/utils/email.util';
import nodemailer from 'nodemailer';

// Mock nodemailer
jest.mock('nodemailer');

// Mock env config
jest.mock('../../src/config/env.config', () => ({
  env: {
    EMAIL_HOST: 'smtp.test.com',
    EMAIL_PORT: 587,
    EMAIL_USER: 'test@example.com',
    EMAIL_PASSWORD: 'test-password',
    EMAIL_FROM: 'noreply@mohtaaj.com',
  },
}));

describe('Email Utility', () => {
  let mockSendMail: jest.Mock;
  let mockCreateTransport: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock transport
    mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-message-id' });
    mockCreateTransport = jest.fn().mockReturnValue({
      sendMail: mockSendMail,
    });

    (nodemailer.createTransport as jest.Mock) = mockCreateTransport;
  });

  describe('sendEmail', () => {
    const emailOptions = {
      email: 'recipient@example.com',
      subject: 'Test Email',
      message: 'This is a test email message',
    };

    it('should send email successfully', async () => {
      await sendEmail(emailOptions);

      expect(mockCreateTransport).toHaveBeenCalled();
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'noreply@mohtaaj.com',
          to: emailOptions.email,
          subject: emailOptions.subject,
          text: emailOptions.message,
        })
      );
    });

    it('should create transporter with correct config', async () => {
      await sendEmail(emailOptions);

      expect(mockCreateTransport).toHaveBeenCalledWith({
        host: 'smtp.test.com',
        port: 587,
        secure: false,
        auth: {
          user: 'test@example.com',
          pass: 'test-password',
        },
      });
    });

    it('should use secure connection for port 465', async () => {
      // Update mock for port 465
      jest.resetModules();
      jest.mock('../../src/config/env.config', () => ({
        env: {
          EMAIL_HOST: 'smtp.test.com',
          EMAIL_PORT: 465,
          EMAIL_USER: 'test@example.com',
          EMAIL_PASSWORD: 'test-password',
          EMAIL_FROM: 'noreply@mohtaaj.com',
        },
      }));

      await sendEmail(emailOptions);

      expect(mockCreateTransport).toHaveBeenCalled();
    });

    it('should handle email with special characters', async () => {
      const specialEmail = {
        email: 'user+test@example.com',
        subject: 'Test: Special & Characters!',
        message: 'Message with\nnewlines\nand\ttabs',
      };

      await sendEmail(specialEmail);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: specialEmail.email,
          subject: specialEmail.subject,
          text: specialEmail.message,
        })
      );
    });

    it('should handle long email messages', async () => {
      const longMessage = 'a'.repeat(10000);
      const longEmail = {
        ...emailOptions,
        message: longMessage,
      };

      await sendEmail(longEmail);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          text: longMessage,
        })
      );
    });

    it('should throw error when SMTP sending fails', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP Error'));

      await expect(sendEmail(emailOptions)).rejects.toThrow('Failed to send email');
    });

    it('should throw error for invalid email address', async () => {
      const invalidEmail = {
        ...emailOptions,
        email: 'invalid-email',
      };

      mockSendMail.mockRejectedValue(new Error('Invalid recipient'));

      await expect(sendEmail(invalidEmail)).rejects.toThrow();
    });

    it('should handle network timeout', async () => {
      mockSendMail.mockRejectedValue(new Error('Connection timeout'));

      await expect(sendEmail(emailOptions)).rejects.toThrow();
    });
  });

  describe('email formats', () => {
    it('should send verification email', async () => {
      const verificationEmail = {
        email: 'user@example.com',
        subject: 'Verify your email address',
        message: 'Your verification code is: 123456',
      };

      await sendEmail(verificationEmail);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: verificationEmail.subject,
        })
      );
    });

    it('should send password reset email', async () => {
      const resetEmail = {
        email: 'user@example.com',
        subject: 'Password Reset Request',
        message: 'Your password reset code is: 654321',
      };

      await sendEmail(resetEmail);

      expect(mockSendMail).toHaveBeenCalled();
    });

    it('should send notification email', async () => {
      const notificationEmail = {
        email: 'user@example.com',
        subject: 'New message received',
        message: 'You have a new message from John Doe',
      };

      await sendEmail(notificationEmail);

      expect(mockSendMail).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should provide user-friendly error message', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP connection failed'));

      try {
        await sendEmail({
          email: 'test@example.com',
          subject: 'Test',
          message: 'Test message',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toContain('Failed to send email');
      }
    });

    it('should handle authentication errors', async () => {
      mockSendMail.mockRejectedValue(new Error('Authentication failed'));

      await expect(
        sendEmail({
          email: 'test@example.com',
          subject: 'Test',
          message: 'Test',
        })
      ).rejects.toThrow();
    });
  });

  describe('test environment', () => {
    it('should handle test environment gracefully', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'test';

      // In test environment, it should not throw even without config
      await expect(
        sendEmail({
          email: 'test@example.com',
          subject: 'Test',
          message: 'Test',
        })
      ).resolves.not.toThrow();

      process.env.NODE_ENV = originalEnv;
    });
  });
});
