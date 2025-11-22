import nodemailer from 'nodemailer';
import { env } from '../../config/env.config';

interface SendEmailOptions {
  email: string;
  subject: string;
  message: string;
}

// Send email using SMTP
const sendViaSMTP = async (options: SendEmailOptions): Promise<void> => {
  if (!env.EMAIL_HOST || !env.EMAIL_USER || !env.EMAIL_PASSWORD) {
    // In test environment, just log instead of throwing
    if (process.env.NODE_ENV === 'test') {
      console.log('Test environment: Email would be sent to', options.email);
      return;
    }
    throw new Error('SMTP configuration missing');
  }

  const transporter = nodemailer.createTransport({
    host: env.EMAIL_HOST,
    port: env.EMAIL_PORT,
    secure: env.EMAIL_PORT === 465,
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASSWORD,
    },
  });

  const mailOptions = {
    from: env.EMAIL_FROM || 'Mohtaaj <noreply@mohtaaj.com>',
    to: options.email,
    subject: options.subject,
    text: options.message,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✓ Email sent via SMTP:', info.messageId);
  } catch (error) {
    console.error('SMTP sending failed:', error);
    throw error;
  }
};

// Main email function - uses SMTP
export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  try {
    await sendViaSMTP(options);
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    throw new Error('Failed to send email. Please contact support.');
  }
};
