# Mohtaaj Marketplace - Backend API

## Project Overview

**Mohtaaj** is a full-featured marketplace backend for item exchange, donation, and selling with gamification, built with Node.js, TypeScript, Express, and PostgreSQL.

---

## Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.6
- **Framework**: Express 4.21
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT (access + refresh tokens)
- **Real-time**: Socket.IO
- **File Storage**: AWS S3 / Cloudinary
- **Email**: Nodemailer
- **Testing**: Jest (410 tests, 100% passing)
- **Security**: Helmet, bcrypt, rate limiting

---

## Core Features

### 1. **Authentication & Users**
- User registration with email verification
- Login with JWT tokens (access + refresh)
- Password reset with email codes
- User profiles with avatars
- User ratings and reputation scores
- Referral system
- Multi-language support (English/Arabic)

### 2. **Marketplace**
- **Items**: Create, browse, search, and filter items
- **Categories**: Dynamic hierarchical categories with icons
- **Offers**: Price negotiation system
- **Requests**: Post wanted items with smart matching algorithm
- **Favorites**: Bookmark items
- Item status: active, closed, donated, sold, reported
- Featured items

### 3. **Communication**
- **Real-time Chat**: Socket.IO-powered messaging
- Message types: text, images
- Unread counters for buyer/seller
- Message editing and deletion
- Read receipts

### 4. **Gamification System**
- **Points**: Earn/spend points for actions
- **Badges**: Auto-awarded, redeemable, challenge-based
- **Challenges**: Weekly challenges with rewards
- Leaderboards and achievements
- Reputation scoring

### 5. **Notifications**
- Real-time push notifications
- Email notifications
- Types: offers, messages, items, challenges, reports
- Mark as read/unread
- Multi-language notification templates

### 6. **Content Moderation**
- Report system (items, users, messages)
- Admin review and resolution
- User suspension system
- Audit logs

### 7. **Admin Dashboard**
- User management (view, suspend, delete, role updates)
- Report moderation with enriched target details
- Comprehensive statistics dashboard
- Growth analytics and charts
- Badge rule configuration
- Activity tracking
- Category management

### 8. **File Management**
- Image uploads (AWS S3 / Cloudinary)
- Image optimization with Sharp
- Multiple image support per item
- Avatar uploads

---

## Database Models (21 Tables)

| Model | Purpose |
|-------|---------|
| User | User accounts and profiles |
| TokenBlacklist | Invalidated JWT tokens |
| Category | Hierarchical item categories |
| Item | Marketplace items |
| Chat | Conversations between users |
| Message | Chat messages |
| Offer | Price offers on items |
| Request | Wanted item requests |
| Point | Gamification points ledger |
| Report | Content moderation reports |
| Favorite | Bookmarked items |
| Notification | User notifications |
| Badge | Achievement badges |
| UserBadge | User-earned badges |
| Rating | User ratings |
| Referral | Referral tracking |
| PointRule | Point earning/spending rules |
| BadgeRule | Badge awarding rules |
| Challenge | Weekly challenges |
| ChallengeProgress | User challenge progress |
| EventLog | System event logging |
| AdminAuditLog | Admin action tracking |
| UserSuspension | User suspension records |

---

## API Modules

### Public Modules
1. **Auth** (`/api/auth`)
   - Register, login, logout
   - Email verification
   - Password reset
   - Token refresh

2. **Users** (`/api/users`)
   - Profile management
   - User details
   - Ratings

3. **Items** (`/api/items`)
   - CRUD operations
   - Search and filtering
   - Item matching

4. **Categories** (`/api/categories`)
   - List categories
   - Category hierarchy

5. **Offers** (`/api/offers`)
   - Create/accept/reject offers
   - Offer history

6. **Requests** (`/api/requests`)
   - Create requests
   - Match with items

7. **Chats** (`/api/chats`)
   - Create conversations
   - Send/receive messages
   - Mark as read

8. **Favorites** (`/api/favorites`)
   - Add/remove favorites
   - List favorites

9. **Notifications** (`/api/notifications`)
   - List notifications
   - Mark as read
   - Delete notifications

10. **Reports** (`/api/reports`)
    - Submit reports
    - View report status

11. **Points** (`/api/points`)
    - View balance
    - Transaction history
    - Redeem points

12. **Badges** (`/api/badges`)
    - View badges
    - Redeem badges
    - User badges

13. **Challenges** (`/api/challenges`)
    - Active challenges
    - Progress tracking
    - Leaderboard

14. **Upload** (`/api/upload`)
    - Image uploads
    - File management

### Admin Modules (`/api/admin`)

15. **CRM**
    - User management
    - Suspensions
    - Activity timelines

16. **Reports**
    - Review reports
    - Resolve/reject
    - Statistics

17. **Dashboard**
    - Platform statistics
    - Growth analytics
    - Top users
    - Category stats

18. **Gamification**
    - Point rules
    - Badge rules
    - Challenge management

---

## Key Features Detail

### Smart Request Matching
- Automatic item-request matching
- Scoring algorithm based on:
  - Category match (30 points)
  - City match (20 points)
  - Keyword relevance
  - Freshness
- Sorted by match score

### Gamification Events
- `USER_REGISTERED`: Welcome points
- `ITEM_CREATED`: Creation rewards
- `OFFER_ACCEPTED`: Transaction rewards
- `MESSAGE_SENT`: Engagement rewards
- `CHALLENGE_COMPLETED`: Bonus rewards

### Security Features
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting
- Helmet security headers
- Input validation with Zod
- Token blacklisting
- Role-based access control (user/admin/moderator)

### Real-time Features
- Live chat messaging
- Online status tracking
- Typing indicators
- Message delivery status

---

## Testing Coverage

- **21 Test Suites**
- **410 Unit Tests**
- **100% Passing Rate**

### Test Coverage:
- ✅ Utilities (44 tests)
- ✅ Core Modules (197 tests)
- ✅ Admin Modules (120 tests)

**Tested Areas:**
- Authentication flows
- CRUD operations
- Gamification logic
- Chat messaging
- Report moderation
- Admin functionality
- Email utilities
- Response formatting

---

## Environment Variables

```env
# Server
PORT=5000
NODE_ENV=production

# Database
DATABASE_URL=postgresql://...

# JWT
JWT_ACCESS_SECRET=secret
JWT_REFRESH_SECRET=secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=email@example.com
EMAIL_PASSWORD=password
EMAIL_FROM=noreply@mohtaaj.com

# Storage (AWS S3 or Cloudinary)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_BUCKET_NAME=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Client
CLIENT_URL=http://localhost:3000
```

---

## Project Structure

```
mohtaaj-backend/
├── prisma/
│   ├── schema.prisma         # Database schema (21 models)
│   ├── migrations/           # Database migrations
│   └── seed.ts              # Seed data
├── src/
│   ├── modules/             # Feature modules
│   │   ├── auth/           # Authentication
│   │   ├── users/          # User management
│   │   ├── items/          # Items marketplace
│   │   ├── categories/     # Categories
│   │   ├── offers/         # Price offers
│   │   ├── requests/       # Item requests
│   │   ├── chats/          # Real-time chat
│   │   ├── favorites/      # Favorites
│   │   ├── notifications/  # Notifications
│   │   ├── reports/        # Content moderation
│   │   ├── points/         # Points system
│   │   ├── badges/         # Badge system
│   │   ├── challenges/     # Challenges
│   │   ├── upload/         # File uploads
│   │   └── admin/          # Admin panel
│   ├── common/
│   │   ├── middleware/     # Auth, error handling, rate limit
│   │   ├── types/          # TypeScript types, errors
│   │   ├── utils/          # Utilities (bcrypt, jwt, email)
│   │   └── i18n/           # Internationalization
│   ├── config/
│   │   ├── database.config.ts
│   │   ├── env.config.ts
│   │   └── swagger.config.ts
│   ├── socket/             # Socket.IO handlers
│   ├── events/             # Event emitters
│   ├── app.ts              # Express app
│   └── index.ts            # Entry point
├── tests/                   # Jest tests (410 tests)
│   ├── utils/              # Utility tests
│   └── modules/            # Module tests
├── dist/                    # Compiled JavaScript
└── docs/                    # API documentation
```

---

## Installation & Setup

```bash
# Install dependencies
npm install

# Setup database
npx prisma migrate dev
npx prisma generate

# Seed database
npm run prisma:seed

# Development
npm run dev

# Build
npm run build

# Production
npm start

# Tests
npm test
```

---

## API Documentation

- **Postman Collection**: `Mohtaaj Backend API.postman_collection.json`
- **Swagger/OpenAPI**: Available at `/api-docs` when running
- **Test Coverage**: View with `npm test -- --coverage`

---

## Production Ready

✅ **Security**: Helmet, rate limiting, JWT, bcrypt
✅ **Testing**: 410 tests, 100% passing
✅ **Scalability**: Prisma ORM, connection pooling
✅ **Real-time**: Socket.IO for live features
✅ **Monitoring**: Event logs, audit logs
✅ **I18n**: English/Arabic support
✅ **File Storage**: AWS S3 / Cloudinary
✅ **Email**: Nodemailer with templates

---

## Key Metrics

- **21 Database Models**
- **18 API Modules**
- **410 Unit Tests**
- **120+ API Endpoints**
- **2 Languages** (EN/AR)
- **3 User Roles** (user, moderator, admin)
- **8 Event Types** for gamification

---

**Version**: 1.0.0
**License**: ISC
**Last Updated**: 2025-01-20
