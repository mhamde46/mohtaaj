# Mohtaaj Backend - Unit Testing Documentation

This directory contains comprehensive unit tests for the Mohtaaj marketplace backend application.

## Table of Contents

- [Overview](#overview)
- [Test Structure](#test-structure)
- [Running Tests](#running-tests)
- [Test Coverage](#test-coverage)
- [Writing Tests](#writing-tests)
- [Mocking Strategy](#mocking-strategy)
- [Test Files](#test-files)

## Overview

The test suite uses **Jest** as the testing framework with **ts-jest** for TypeScript support. All tests follow a consistent pattern of mocking dependencies and testing business logic in isolation.

### Key Features

- **Comprehensive Coverage**: Tests for utilities, services, and modules
- **Isolated Unit Tests**: Each test file mocks external dependencies
- **TypeScript Support**: Full type safety in tests
- **Consistent Patterns**: Standardized test structure across all modules

## Test Structure

```
tests/
├── setup.ts                          # Global test configuration
├── README.md                         # This file
├── utils/                            # Utility function tests
│   ├── bcrypt.util.test.ts          # 6 tests
│   ├── jwt.util.test.ts             # 14 tests
│   ├── response.util.test.ts        # 10 tests
│   └── email.util.test.ts           # 14 tests
└── modules/                          # Module-specific tests
    ├── auth/
    │   └── auth.service.test.ts     # 31 tests
    ├── users/
    │   └── users.service.test.ts    # 7 tests
    ├── items/
    │   └── items.service.test.ts    # 14 tests
    ├── categories/
    │   └── categories.service.test.ts  # 15 tests
    ├── offers/
    │   └── offers.service.test.ts   # 14 tests
    ├── favorites/
    │   └── favorites.service.test.ts   # 14 tests
    ├── points/
    │   └── points.service.test.ts   # 14 tests
    ├── badges/
    │   └── badges.service.test.ts   # 25 tests
    ├── challenges/
    │   └── challenges.service.test.ts  # 24 tests
    ├── chats/
    │   └── chats.service.test.ts    # 22 tests
    ├── requests/
    │   └── requests.service.test.ts # 27 tests
    ├── notifications/
    │   └── notifications.service.test.ts  # 18 tests
    ├── reports/
    │   └── reports.service.test.ts  # 19 tests
    └── admin/
        ├── admin-users.service.test.ts     # 31 tests
        ├── admin-reports.service.test.ts   # 31 tests
        ├── dashboard.service.test.ts       # 29 tests
        └── badge-rules.service.test.ts     # 29 tests
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm test -- --coverage
```

### Run specific test file
```bash
npm test -- auth.service.test.ts
```

### Run tests for specific module
```bash
npm test -- tests/modules/auth/
```

## Test Coverage

The test suite covers:

### ✅ Utility Functions (44 tests)
- **bcrypt.util** (6 tests): Password hashing and comparison
- **jwt.util** (14 tests): Token generation and verification
- **response.util** (10 tests): Unified API response formatting
- **email.util** (14 tests): Email sending with nodemailer

### ✅ Core Modules (197 tests)
- **auth** (31 tests): Registration, login, password reset, email verification, token management
- **users** (7 tests): Profile management, user operations
- **items** (14 tests): CRUD operations, filtering, pagination
- **categories** (15 tests): Hierarchical category management
- **offers** (14 tests): Price negotiation system
- **favorites** (14 tests): Item bookmarking
- **points** (14 tests): Gamification points system
- **badges** (25 tests): Badge system with auto/redeemable/challenge types
- **challenges** (24 tests): Weekly challenge system with progress tracking
- **chats** (22 tests): Chat creation, messaging, read receipts
- **requests** (27 tests): Item request matching with scoring algorithm
- **notifications** (18 tests): Real-time notification system
- **reports** (19 tests): Content moderation and reporting system

### ✅ Admin Modules (120 tests)
- **admin-users** (31 tests): User management, suspension, role updates, activity timeline
- **admin-reports** (31 tests): Report moderation, resolution, statistics
- **dashboard** (29 tests): Dashboard statistics, analytics, growth tracking
- **badge-rules** (29 tests): Badge rule management, CRUD operations

### Total Test Coverage
- **21 Test Suites**
- **410 Total Tests**
- **All Passing** ✅

## Writing Tests

### Test File Template

```typescript
import prisma from '../../../src/config/database.config';
import { NotFoundError } from '../../../src/common/types/error.types';

// Mock dependencies
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    // Mock Prisma models
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('Module Name', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('functionName', () => {
    it('should do something successfully', async () => {
      // Arrange
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockData);

      // Act
      const result = await someFunction(params);

      // Assert
      expect(prisma.user.findUnique).toHaveBeenCalledWith(expectedArgs);
      expect(result).toEqual(expectedResult);
    });
  });
});
```

### Best Practices

1. **Arrange-Act-Assert Pattern**: Structure tests clearly
   ```typescript
   // Arrange: Set up test data and mocks
   const mockUser = { id: '123', name: 'Test' };
   (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

   // Act: Execute the function
   const result = await getUser('123');

   // Assert: Verify the results
   expect(result).toEqual(mockUser);
   ```

2. **Clear Test Names**: Use descriptive test names
   ```typescript
   it('should throw NotFoundError if user does not exist', async () => {
     // Test implementation
   });
   ```

3. **Test Edge Cases**: Cover error scenarios
   ```typescript
   it('should handle empty email gracefully', async () => {
     // Test implementation
   });
   ```

4. **Mock External Dependencies**: Isolate unit under test
   ```typescript
   jest.mock('../../../src/config/database.config');
   jest.mock('../../../src/common/utils/email.util');
   ```

5. **Clean Up After Each Test**
   ```typescript
   beforeEach(() => {
     jest.clearAllMocks();
   });
   ```

## Mocking Strategy

### Database (Prisma)

```typescript
jest.mock('../../../src/config/database.config', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));
```

### Utilities

```typescript
jest.mock('../../../src/common/utils/bcrypt.util');
jest.mock('../../../src/common/utils/jwt.util');
jest.mock('../../../src/common/utils/email.util');
```

### Events

```typescript
jest.mock('../../../src/events', () => ({
  emitGameEvent: jest.fn(() => Promise.resolve()),
  GameEvents: {
    USER_REGISTERED: 'USER_REGISTERED',
    ITEM_CREATED: 'ITEM_CREATED',
  },
}));
```

## Test Configuration

### jest.config.js

- **Preset**: ts-jest for TypeScript support
- **Environment**: Node.js
- **Test Match**: `**/*.test.ts` or `**/*.spec.ts`
- **Setup File**: `tests/setup.ts`
- **Sequential Execution**: `maxWorkers: 1` to avoid database conflicts
- **Coverage**: Collected from `src/**/*.ts`

### setup.ts

Global test configuration including:
- Environment variables setup
- UUID mocking for consistent IDs
- Console method mocking for clean output
- Test timeout configuration

## Test Data

### Mock User

```typescript
const mockUser = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Test User',
  email: 'test@example.com',
  phone: '+1234567890',
  city: 'Test City',
  country: 'Test Country',
  role: 'user',
  // ... other fields
};
```

### Mock Tokens

```typescript
const mockTokens = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
};
```

## Common Test Scenarios

### Testing CRUD Operations

```typescript
describe('createItem', () => {
  it('should create item successfully', async () => {
    (prisma.item.create as jest.Mock).mockResolvedValue(mockItem);
    const result = await createItem(createData);
    expect(result).toEqual(mockItem);
  });
});
```

### Testing Authentication

```typescript
describe('login', () => {
  it('should return tokens on successful login', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    (comparePassword as jest.Mock).mockResolvedValue(true);
    const result = await login({ email, password });
    expect(result).toHaveProperty('tokens');
  });
});
```

### Testing Error Handling

```typescript
describe('getUser', () => {
  it('should throw NotFoundError if user not found', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(getUser('invalid-id')).rejects.toThrow(NotFoundError);
  });
});
```

### Testing Pagination

```typescript
describe('getItems', () => {
  it('should paginate results correctly', async () => {
    (prisma.item.findMany as jest.Mock).mockResolvedValue(mockItems);
    await getItems({ page: 2, pageSize: 10 });
    expect(prisma.item.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 10,
    });
  });
});
```

## Continuous Integration

Tests should be run:
- Before committing code
- In CI/CD pipeline
- Before deploying to production

### Example CI Configuration

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm test -- --coverage
```

## Coverage Goals

- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

## Extending Tests

### Adding New Test File

1. Create test file: `tests/modules/[module]/[module].service.test.ts`
2. Add mocks for dependencies
3. Follow existing test patterns
4. Run tests to verify

### Adding New Test Cases

1. Identify edge cases
2. Write descriptive test names
3. Mock required dependencies
4. Assert expected behavior

## Troubleshooting

### Tests Failing

1. **Check mocks**: Ensure all dependencies are properly mocked
2. **Clear cache**: Run `jest --clearCache`
3. **Check setup**: Verify `tests/setup.ts` is configured correctly
4. **Database issues**: Ensure test database is accessible

### Slow Tests

1. **Parallel execution**: Adjust `maxWorkers` in jest.config.js
2. **Mock optimization**: Reduce unnecessary mock calls
3. **Test isolation**: Ensure tests don't depend on each other

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [ts-jest Documentation](https://kulshekhar.github.io/ts-jest/)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)

## Contributing

When adding new features:
1. Write tests first (TDD approach recommended)
2. Ensure all tests pass
3. Maintain coverage above 80%
4. Update this README if adding new patterns

## License

This project is part of the Mohtaaj marketplace backend application.
