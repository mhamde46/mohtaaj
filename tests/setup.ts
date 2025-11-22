import { jest } from '@jest/globals';

// Mock uuid module
jest.mock('uuid', () => ({
  v4: jest.fn(() => '123e4567-e89b-12d3-a456-426614174000'),
}));

// Set up test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3000';
process.env.DATABASE_URL = 'prisma+postgres://accelerate.prisma-data.net/?api_key=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqd3RfaWQiOjEsInNlY3VyZV9rZXkiOiJza19yaUpYRURraW93TkIyaWtKUzZua2YiLCJhcGlfa2V5IjoiMDFLQUcyUkZRM0tDV0ZRMVRBWFYyWVdGNTciLCJ0ZW5hbnRfaWQiOiIwZGNjMGQ3MWFiZjY0ZWU4OWFmMzY4ZjdkZDMwMDk5OTU0YzZmNjlkMGU3ZDM4OTRhMzk3M2MyN2JjZmU2MGYzIiwiaW50ZXJuYWxfc2VjcmV0IjoiZDVlODc2ZTktNjFiNy00MTZjLWJjODgtNzI4ZTUzNTM0ZjdlIn0.WQBebNtAEYNqeesHkjnLuFtBnsN6TzoSrFWen5vZMi4';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-testing';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-testing';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-api-key';
process.env.CLOUDINARY_API_SECRET = 'test-api-secret';
process.env.AWS_REGION = 'us-east-1';
process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';
process.env.AWS_BUCKET_NAME = 'test-bucket';
process.env.EMAIL_HOST = 'smtp.test.com';
process.env.EMAIL_PORT = '587';
process.env.EMAIL_USER = 'test@test.com';
process.env.EMAIL_PASSWORD = 'test-password';
process.env.EMAIL_FROM = 'noreply@mohtaaj.com';

// Mock console methods to reduce noise in test output
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

// Set test timeout
jest.setTimeout(10000);
