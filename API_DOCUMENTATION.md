# Mohtaaj Platform - Complete API Documentation

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Authentication System](#authentication-system)
4. [User Management](#user-management)
5. [Item Marketplace](#item-marketplace)
6. [Category System](#category-system)
7. [Favorites System](#favorites-system)
8. [Offer & Negotiation System](#offer--negotiation-system)
9. [Request System](#request-system)
10. [Real-time Chat System](#real-time-chat-system)
11. [Reporting System](#reporting-system)
12. [Gamification System](#gamification-system)
13. [Notification System](#notification-system)
14. [Admin CRM System](#admin-crm-system)
15. [File Upload System](#file-upload-system)
16. [WebSocket Events](#websocket-events)

---

## Overview

**Mohtaaj** is a comprehensive marketplace platform backend designed for buying, selling, and exchanging items. Similar to platforms like OLX, Letgo, or OfferUp, it provides a complete ecosystem for users to list items, negotiate prices, chat in real-time, and engage through a gamification system.

### Technology Stack
- **Backend Framework**: Node.js with TypeScript and Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Real-time Communication**: Socket.IO for WebSocket connections
- **Authentication**: JWT (JSON Web Tokens) with refresh token mechanism
- **File Storage**: AWS S3 for image hosting
- **Email Service**: Resend/Nodemailer for transactional emails
- **Security**: Helmet, CORS, Rate Limiting, bcrypt password hashing
- **Validation**: Zod schemas for input validation

### Key Features
- User registration and authentication with email verification
- Item listing with admin approval workflow
- Real-time messaging between users
- Offer and negotiation system
- Item request posting for wanted items
- Comprehensive gamification (points, badges, challenges)
- Advanced admin CRM with analytics
- Content moderation and reporting
- Notification system
- Leaderboards and user reputation

---

## Architecture

### Database Models (21 Total)

1. **User** - Platform users with roles (user/admin)
2. **TokenBlacklist** - Revoked JWT tokens for logout
3. **Category** - Hierarchical item categories
4. **Item** - Marketplace listings
5. **Chat** - Conversation threads between users
6. **Message** - Individual chat messages
7. **Offer** - Price negotiation offers on items
8. **Request** - User requests for specific items they want
9. **Favorite** - Saved/favorited items
10. **Report** - Reports for inappropriate content/users
11. **Rating** - User ratings and reviews
12. **Notification** - In-app notifications
13. **Point** - Gamification points transactions
14. **Badge** - Achievement badges
15. **UserBadge** - User-earned badges with timestamps
16. **PointRule** - Configurable point earning rules
17. **BadgeRule** - Badge earning criteria
18. **Challenge** - Weekly/timed challenges
19. **ChallengeProgress** - User progress on challenges
20. **EventLog** - Gamification event tracking
21. **Referral** - Referral system tracking

### System Enums

**ItemStatus**: `pending`, `active`, `closed`, `reported`
**ItemCondition**: `new`, `like_new`, `good`, `fair`, `poor`
**OfferStatus**: `pending`, `accepted`, `rejected`, `cancelled`
**RequestStatus**: `active`, `fulfilled`, `closed`
**MessageType**: `text`, `image`, `system`
**PointType**: `earned`, `spent`, `bonus`, `penalty`
**ReportTargetType**: `item`, `user`, `message`
**BadgeType**: `auto`, `redeemable`, `challenge`

### Notification Types
- `new_message` - New chat message received
- `new_offer` - New offer on your item
- `offer_accepted` - Your offer was accepted
- `offer_rejected` - Your offer was rejected
- `item_favorited` - Someone favorited your item
- `new_rating` - You received a new rating
- `badge_earned` - You earned a new badge
- `challenge_completed` - You completed a challenge
- `points_earned` - You earned points
- `request_fulfilled` - Your request was fulfilled
- `system` - System notification

---

## Authentication System

### Base Path: `/api/auth`

The authentication system uses JWT tokens with a dual-token approach: short-lived access tokens (15 minutes) and long-lived refresh tokens (7 days). Passwords are hashed using bcrypt, and email verification is required for full account access.

### Endpoints

#### 1. User Registration
**POST** `/api/auth/register`

Creates a new user account and sends a verification email.

**Request Body:**
- `name` (string, required): User's full name
- `email` (string, required): Valid email address
- `password` (string, required): Minimum 6 characters
- `phone` (string, required): Phone number
- `city` (string, required): City name
- `country` (string, required): Country name
- `avatarUrl` (string, optional): URL to profile picture

**Response:**
- `user`: User object (without password)
- `accessToken`: JWT access token
- `refreshToken`: JWT refresh token

**Business Logic:**
- Email and phone uniqueness validation
- Password hashing with bcrypt
- Automatic email verification code generation
- Verification email sent to user
- Default role set to 'user'
- Email verification status set to false (requires verification)
- Triggers `USER_REGISTERED` gamification event

---

#### 2. User Login
**POST** `/api/auth/login`

Authenticates a user and returns access tokens.

**Request Body:**
- `email` (string, required): User's email
- `password` (string, required): User's password

**Response:**
- `user`: User object with reputation score
- `accessToken`: JWT access token
- `refreshToken`: JWT refresh token

**Business Logic:**
- Email and password validation
- Password comparison using bcrypt
- Token generation with user ID and role
- Triggers `USER_LOGIN` gamification event
- Returns aggregated reputation from ratings

---

#### 3. Refresh Token
**POST** `/api/auth/refresh`

Generates new access and refresh tokens using a valid refresh token.

**Request Body:**
- `refreshToken` (string, required): Current refresh token

**Response:**
- `accessToken`: New JWT access token
- `refreshToken`: New JWT refresh token

**Business Logic:**
- Validates refresh token signature
- Checks if token is blacklisted
- Blacklists old refresh token
- Issues new token pair
- Maintains user session continuity

---

#### 4. Logout
**POST** `/api/auth/logout`

Invalidates both access and refresh tokens.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `refreshToken` (string, required): Refresh token to blacklist

**Response:**
- Success message

**Business Logic:**
- Extracts access token from header
- Blacklists both tokens with expiration times
- Prevents token reuse
- Ensures secure logout

---

#### 5. Forgot Password
**POST** `/api/auth/forgot-password`

Initiates password reset by sending a verification code to email.

**Request Body:**
- `email` (string, required): User's email address

**Response:**
- Success message

**Business Logic:**
- Verifies email exists in database
- Generates 6-digit reset code
- Stores hashed code with 15-minute expiration
- Sends reset code via email
- Rate limited to prevent abuse (5 requests per 15 minutes)

---

#### 6. Check Reset Code
**POST** `/api/auth/check-reset-code`

Verifies the password reset code validity.

**Request Body:**
- `email` (string, required): User's email
- `code` (string, required): 6-digit reset code

**Response:**
- `resetToken`: Temporary token for password reset

**Business Logic:**
- Validates code exists and not expired
- Compares hashed code with stored value
- Issues time-limited reset token (15 minutes)
- Code is single-use

---

#### 7. Reset Password
**PATCH** `/api/auth/reset-password`

Resets user password using reset token.

**Request Body:**
- `resetToken` (string, required): Token from check-reset-code
- `newPassword` (string, required): New password (min 6 chars)

**Response:**
- Success message

**Business Logic:**
- Validates reset token
- Hashes new password with bcrypt
- Updates user password in database
- Clears reset code and expiration
- User must login with new password

---

#### 8. Send Verification Code
**POST** `/api/auth/send-verification-code`

Sends email verification code to user (requires authentication).

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Requires authentication (user must be logged in)
- Checks if email already verified
- Generates 6-digit verification code
- Stores hashed code with 15-minute expiration
- Sends code via email
- Rate limited to prevent spam (3 requests per 15 minutes)

---

#### 9. Verify Email
**POST** `/api/auth/verify-email`

Verifies user email with the sent code.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `code` (string, required): 6-digit verification code

**Response:**
- Success message

**Business Logic:**
- Requires authentication (user must be logged in)
- Validates code exists and not expired
- Compares hashed code
- Sets `emailVerifiedAt` timestamp
- Clears verification code and expiration
- Triggers `EMAIL_VERIFIED` gamification event
- May unlock additional platform features

---

#### 10. Verification Status
**GET** `/api/auth/verification-status`

Checks if user's email is verified.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- `emailVerified` (boolean): Verification status

---

## User Management

### Base Path: `/api/users`

User management handles user profiles, reputation, ratings, and public user information.

### Endpoints

#### 1. Get Top Users (Leaderboard)
**GET** `/api/users/top-users`

Retrieves users ranked by reputation score.

**Query Parameters:**
- `limit` (number, optional, default: 10): Number of users to return

**Response:**
- Array of user objects with:
  - User details (id, name, avatar, location)
  - `reputation` (number): Average rating score
  - `totalRatings` (number): Count of ratings received

**Business Logic:**
- Calculates average rating from Rating model
- Orders by reputation descending
- Only includes users with at least one rating
- Excludes suspended users
- Public endpoint (no authentication required)

---

#### 2. Get Current User Profile
**GET** `/api/users/me`

Retrieves authenticated user's complete profile.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Complete user object including:
  - Personal information
  - Location data
  - Email verification status
  - Points balance
  - Reputation score
  - Statistics (items count, ratings count, etc.)

**Business Logic:**
- Fetches user from token
- Includes related data (points, badges)
- Excludes sensitive data (password, reset codes)
- Shows complete profile only to owner

---

#### 3. Update Current User Profile
**PATCH** `/api/users/me`

Updates authenticated user's profile information.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body (all optional):**
- `name` (string): Full name
- `phone` (string): Phone number
- `city` (string): City name
- `country` (string): Country name
- `avatarUrl` (string): Profile picture URL

**Response:**
- Updated user object

**Business Logic:**
- Only updates provided fields
- Validates data types and formats
- Cannot update email, phone, role, or verification status
- Returns updated profile immediately
- May trigger `PROFILE_COMPLETED` gamification event if profile becomes complete

---

#### 4. Change Password
**PATCH** `/api/users/me/password`

Changes authenticated user's password.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `currentPassword` (string, required): Current password
- `newPassword` (string, required): New password (min 6 chars)

**Response:**
- Success message

**Business Logic:**
- Verifies current password with bcrypt
- Validates new password meets requirements
- Hashes new password
- Updates database
- Does not invalidate existing sessions
- Rate limited to prevent brute force

---

#### 5. Get User by ID
**GET** `/api/users/:id`

Retrieves public profile of any user.

**URL Parameters:**
- `id` (string): User ID

**Response:**
- Public user profile:
  - Basic info (name, avatar, location)
  - Reputation score
  - Total ratings count
  - Member since date
  - Active items count

**Business Logic:**
- Returns limited public information
- Excludes private data (email, phone, etc.)
- Shows reputation and rating statistics
- Available to all authenticated users
- Returns 404 if user not found or suspended

---

#### 6. Get User's Items
**GET** `/api/users/:id/items`

Retrieves all active items posted by a specific user.

**URL Parameters:**
- `id` (string): User ID

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)
- `status` (string, optional): Filter by item status

**Response:**
- Paginated list of items
- Meta information (total count, pages)

**Business Logic:**
- Only shows active items to public
- Owner can see all their items (including pending)
- Admins can see all items
- Ordered by creation date (newest first)
- Includes item images and category

---

#### 7. Get User's Ratings
**GET** `/api/users/:id/ratings`

Retrieves all ratings received by a user.

**URL Parameters:**
- `id` (string): User ID

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)

**Response:**
- Paginated list of ratings with:
  - Rating score (1-5)
  - Comment
  - Rater information (name, avatar)
  - Date created

**Business Logic:**
- Public endpoint
- Shows all ratings chronologically
- Includes rater details for transparency
- Excludes deleted ratings
- Displays average rating at top

---

#### 8. Rate a User
**POST** `/api/users/:id/rate`

Submits a rating for another user.

**URL Parameters:**
- `id` (string): User ID to rate

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `rating` (number, required): Rating score (1-5)
- `comment` (string, optional): Review comment

**Response:**
- Created rating object

**Business Logic:**
- Cannot rate yourself
- One rating per user pair (updates if exists)
- Rating must be 1-5
- Comment is optional
- Triggers `RATING_RECEIVED` notification to rated user
- Updates user's overall reputation
- May trigger `RATING_RECEIVED` gamification event

---

## Item Marketplace

### Base Path: `/api/items`

The core marketplace system where users post, browse, and manage items for sale or giveaway.

### Endpoints

#### 1. Create Item
**POST** `/api/items`

Creates a new item listing (requires admin approval).

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `title` (string, required): Item title
- `description` (string, required): Detailed description
- `categoryId` (string, required): Category ID
- `price` (number, optional): Price (null or 0 for free items)
- `isFree` (boolean, optional, default: true): Whether item is free
- `condition` (enum, optional): new, like_new, good, fair, poor
- `images` (string[], required): Array of image URLs (min 1)
- `city` (string, required): Item city location
- `geoLat` (number, optional): Latitude coordinate
- `geoLng` (number, optional): Longitude coordinate

**Response:**
- Created item object with status 'pending'

**Business Logic:**
- Item starts in 'pending' status (awaits admin approval)
- User must not be suspended
- Minimum 1 image required
- Category must exist and be active
- City is required, geo coordinates are optional
- If price is provided and > 0, isFree is set to false automatically
- Triggers `ITEM_POSTED` gamification event
- Notifies admins for review
- Stores view count starting at 0

---

#### 2. Get All Items
**GET** `/api/items`

Retrieves all active items with filtering and search.

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)
- `categoryId` (string, optional): Filter by category
- `condition` (enum, optional): Filter by condition
- `minPrice` (number, optional): Minimum price
- `maxPrice` (number, optional): Maximum price
- `search` (string, optional): Search in title/description
- `sortBy` (string, optional): createdAt, price, views (default: createdAt)
- `sortOrder` (string, optional): asc, desc (default: desc)
- `latitude` (number, optional): For location-based sorting
- `longitude` (number, optional): For location-based sorting

**Response:**
- Paginated list of items
- Each item includes:
  - Basic details
  - Primary image
  - Category information
  - Owner details (name, avatar, reputation)
  - Favorite count
  - View count

**Business Logic:**
- Only shows 'active' items
- Full-text search in title and description
- Price range filtering
- Category filtering includes subcategories
- Location-based sorting if coordinates provided
- Multi-field sorting support
- Public endpoint (no authentication required)

---

#### 3. Get Featured Items
**GET** `/api/items/featured`

Retrieves items marked as featured by admins.

**Query Parameters:**
- `limit` (number, optional, default: 10)

**Response:**
- Array of featured items

**Business Logic:**
- Only active items can be featured
- Featured status set by admins
- Ordered by featured date (newest first)
- Typically shown on homepage/top of listings
- Public endpoint

---

#### 4. Get My Items
**GET** `/api/items/my`

Retrieves authenticated user's own items (all statuses).

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)
- `status` (enum, optional): pending, active, closed, reported

**Response:**
- Paginated list of user's items with all statuses

**Business Logic:**
- Shows items in all statuses (pending, active, closed)
- User can see approval status
- Ordered by creation date
- Includes rejection reasons if applicable
- Shows admin feedback

---

#### 5. Get Items by Category
**GET** `/api/items/category/:categoryIdOrSlug`

Retrieves items in a specific category and its subcategories.

**URL Parameters:**
- `categoryIdOrSlug` (string): Category ID or slug

**Query Parameters:**
- Same as "Get All Items"

**Response:**
- Paginated list of items in category tree

**Business Logic:**
- Includes items from subcategories recursively
- Supports category slug or ID
- Same filtering as main item list
- Public endpoint

---

#### 6. Get Single Item
**GET** `/api/items/:id`

Retrieves detailed information for a specific item.

**URL Parameters:**
- `id` (string): Item ID

**Response:**
- Complete item details including:
  - All images
  - Owner information and reputation
  - Category with parent categories
  - Full location details
  - View count
  - Favorite count
  - Related offers (if owner)
  - Whether current user favorited it

**Business Logic:**
- Increments view count on each access
- Different views for owner vs. public
- Owner sees all offers and analytics
- Public sees limited information
- Returns similar items suggestions
- 404 if item not found or not active (unless owner/admin)

---

#### 7. Get Similar Items
**GET** `/api/items/:id/similar`

Finds items similar to a given item.

**URL Parameters:**
- `id` (string): Item ID

**Query Parameters:**
- `limit` (number, optional, default: 5)

**Response:**
- Array of similar items

**Business Logic:**
- Matches by same category
- Excludes the original item
- Price range similarity (±20%)
- Same condition preference
- Location proximity if available
- Ordered by relevance
- Public endpoint

---

#### 8. Update Item
**PATCH** `/api/items/:id`

Updates an existing item (owner only).

**URL Parameters:**
- `id` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body (all optional):**
- `title` (string)
- `description` (string)
- `price` (number)
- `isFree` (boolean)
- `condition` (enum)
- `images` (string[])
- `city` (string)
- `geoLat` (number)
- `geoLng` (number)

**Response:**
- Updated item object

**Business Logic:**
- Only owner can update
- Cannot update if item is closed
- Major edits may require re-approval
- Admins can update any item
- Maintains edit history
- Notifies watchers of significant changes

---

#### 9. Delete Item
**DELETE** `/api/items/:id`

Soft deletes an item.

**URL Parameters:**
- `id` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Soft delete (keeps in database)
- Only owner or admin can delete
- Cascades to related data (offers, favorites)
- Cannot be undone by user
- Admins can restore if needed
- Refunds points if item was featured

---

#### 10. Close Item
**POST** `/api/items/:id/close`

Marks an item as sold/closed.

**URL Parameters:**
- `id` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Updated item with status 'closed'

**Business Logic:**
- Changes status from 'active' to 'closed'
- Only owner can close
- Item no longer appears in public listings
- Triggers `ITEM_CLOSED` gamification event
- Notifies interested users
- Cancels pending offers
- Owner can view closed items in history

---

#### 11. Feature Item (Admin)
**PATCH** `/api/items/:id/feature`

Toggles featured status of an item.

**URL Parameters:**
- `id` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Updated item object

**Business Logic:**
- Admin only
- Toggles isFeatured boolean
- Featured items appear at top of listings
- Triggers `ITEM_FEATURED` notification to owner
- May award bonus points to owner
- Logs action in audit log

---

#### 12. Get Items by User ID
**GET** `/api/items/user/:userId`

Retrieves active items posted by a specific user.

**URL Parameters:**
- `userId` (string): User ID

**Query Parameters:**
- Same pagination as other endpoints

**Response:**
- Paginated list of user's active items

**Business Logic:**
- Same as "Get User's Items" endpoint
- Public endpoint
- Shows only active items to public
- Owner sees all statuses

---

## Category System

### Base Path: `/api/categories`

Hierarchical category management for organizing marketplace items.

### Endpoints

#### 1. Create Category (Admin)
**POST** `/api/categories`

Creates a new category or subcategory.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `name` (string, required): Category name
- `slug` (string, required): URL-friendly identifier
- `description` (string, optional): Category description
- `icon` (string, optional): Icon URL or emoji
- `parentId` (string, optional): Parent category ID (for subcategories)

**Response:**
- Created category object

**Business Logic:**
- Admin only
- Slug must be unique
- Supports unlimited nesting levels
- Auto-generates slug if not provided
- Icon can be emoji or image URL
- Logs creation in audit log

---

#### 2. Get All Categories
**GET** `/api/categories`

Retrieves all categories with optional filtering.

**Query Parameters:**
- `parentId` (string, optional): Filter by parent (null for top-level)
- `includeEmpty` (boolean, optional, default: true): Include categories with no items

**Response:**
- Array of category objects with:
  - Category details
  - Item count
  - Subcategory count
  - Parent category info (if applicable)

**Business Logic:**
- Public endpoint
- Returns flat list
- Includes item counts
- Can filter by parent to get hierarchy level
- Excludes empty categories if specified

---

#### 3. Get Category Tree
**GET** `/api/categories/tree`

Retrieves hierarchical category structure.

**Response:**
- Nested category tree with:
  - All category details
  - Children array (recursive)
  - Item counts at each level

**Business Logic:**
- Public endpoint
- Returns full hierarchy
- Recursive subcategory inclusion
- Useful for navigation menus
- Cached for performance
- Ordered by name alphabetically

---

#### 4. Get Popular Categories
**GET** `/api/categories/popular`

Retrieves categories with most active items.

**Query Parameters:**
- `limit` (number, optional, default: 10)

**Response:**
- Array of categories ordered by item count

**Business Logic:**
- Counts only active items
- Orders by item count descending
- Includes subcategory aggregation
- Public endpoint
- Useful for homepage display

---

#### 5. Get Category by Slug
**GET** `/api/categories/slug/:slug`

Retrieves a category by its slug identifier.

**URL Parameters:**
- `slug` (string): Category slug

**Response:**
- Category object with:
  - Full details
  - Parent category chain
  - Subcategories
  - Item count

**Business Logic:**
- Public endpoint
- SEO-friendly URLs
- Case-insensitive matching
- Returns full hierarchy context
- 404 if not found

---

#### 6. Get Category by ID
**GET** `/api/categories/:id`

Retrieves a category by ID.

**URL Parameters:**
- `id` (string): Category ID

**Response:**
- Complete category object

**Business Logic:**
- Same as get by slug
- Public endpoint
- Includes parent chain and children

---

#### 7. Update Category (Admin)
**PATCH** `/api/categories/:id`

Updates an existing category.

**URL Parameters:**
- `id` (string): Category ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body (all optional):**
- `name` (string)
- `slug` (string)
- `description` (string)
- `icon` (string)
- `parentId` (string)

**Response:**
- Updated category object

**Business Logic:**
- Admin only
- Cannot create circular parent relationships
- Slug uniqueness validation
- Moving category updates all descendants
- Logs change in audit log
- Updates item categorization

---

#### 8. Delete Category (Admin)
**DELETE** `/api/categories/:id`

Deletes a category.

**URL Parameters:**
- `id` (string): Category ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Admin only
- Cannot delete if has items (must reassign first)
- Deletes all subcategories recursively
- Logs deletion in audit log
- Requires confirmation for categories with subcategories

---

## Favorites System

### Base Path: `/api/favorites`

Allows users to save items for later viewing.

### Endpoints

#### 1. Add to Favorites
**POST** `/api/favorites/:itemId`

Adds an item to user's favorites.

**URL Parameters:**
- `itemId` (string): Item ID to favorite

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Created favorite object

**Business Logic:**
- Idempotent (no error if already favorited)
- Cannot favorite own items
- Item must be active
- Increments favorite count on item
- Creates notification for item owner
- Used for personalized recommendations

---

#### 2. Remove from Favorites
**DELETE** `/api/favorites/:itemId`

Removes an item from favorites.

**URL Parameters:**
- `itemId` (string): Item ID to unfavorite

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Decrements favorite count
- No error if not favorited
- Soft delete (keeps history)

---

#### 3. Get User's Favorites
**GET** `/api/favorites`

Retrieves all favorited items for authenticated user.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 20)

**Response:**
- Paginated list of favorited items with:
  - Full item details
  - Current availability status
  - Date favorited

**Business Logic:**
- Ordered by favorite date (newest first)
- Excludes deleted items
- Shows current item price/status
- Indicates if item is no longer available

---

#### 4. Check if Favorited
**GET** `/api/favorites/:itemId/check`

Checks if user has favorited a specific item.

**URL Parameters:**
- `itemId` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- `isFavorited` (boolean)

**Business Logic:**
- Fast lookup for UI state
- Used to show/hide favorite button state

---

#### 5. Get Favorite Count
**GET** `/api/favorites/:itemId/count`

Gets total favorite count for an item.

**URL Parameters:**
- `itemId` (string): Item ID

**Response:**
- `count` (number): Total favorites

**Business Logic:**
- Public endpoint
- Shows item popularity
- Cached for performance

---

## Offer & Negotiation System

### Base Path: `/api/offers`

Enables price negotiation between buyers and sellers.

### Endpoints

#### 1. Create Offer
**POST** `/api/offers`

Makes an offer on an item.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `itemId` (string, required): Item to make offer on
- `amount` (number, required): Offer amount
- `message` (string, optional): Message to seller

**Response:**
- Created offer object

**Business Logic:**
- Cannot offer on own items
- Item must be active
- Amount must be positive
- Creates notification for item owner
- Triggers `OFFER_MADE` gamification event
- User can have multiple offers per item
- Tracks offer history

---

#### 2. Get Received Offers
**GET** `/api/offers/received`

Retrieves offers received on user's items.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)
- `status` (enum, optional): pending, accepted, rejected, cancelled

**Response:**
- Paginated list of offers with:
  - Offer details
  - Item information
  - Buyer information
  - Timestamps

**Business Logic:**
- Shows offers on user's items
- Ordered by creation date (newest first)
- Grouped by item
- Includes buyer reputation

---

#### 3. Get Sent Offers
**GET** `/api/offers/sent`

Retrieves offers made by user.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- Same as received offers

**Response:**
- Paginated list of sent offers

**Business Logic:**
- Shows user's outgoing offers
- Indicates offer status
- Shows seller responses
- Allows offer cancellation if pending

---

#### 4. Get Offer by ID
**GET** `/api/offers/:id`

Retrieves specific offer details.

**URL Parameters:**
- `id` (string): Offer ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Complete offer object

**Business Logic:**
- Only visible to offer participants (buyer/seller)
- Shows complete message thread
- Indicates current status
- 404 if unauthorized

---

#### 5. Accept Offer
**PATCH** `/api/offers/:id/accept`

Accepts a pending offer.

**URL Parameters:**
- `id` (string): Offer ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Updated offer with status 'accepted'

**Business Logic:**
- Only item owner can accept
- Must be in 'pending' status
- Changes status to 'accepted'
- Notifies buyer via notification and chat
- Triggers `OFFER_ACCEPTED` event (buyer gets points)
- May auto-close item or mark as sold
- Rejects other pending offers optionally

---

#### 6. Reject Offer
**PATCH** `/api/offers/:id/reject`

Rejects a pending offer.

**URL Parameters:**
- `id` (string): Offer ID

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `reason` (string, optional): Rejection reason

**Response:**
- Updated offer with status 'rejected'

**Business Logic:**
- Only item owner can reject
- Must be in 'pending' status
- Changes status to 'rejected'
- Notifies buyer with reason
- Triggers `OFFER_REJECTED` event
- Offer cannot be re-opened

---

#### 7. Cancel Offer
**PATCH** `/api/offers/:id/cancel`

Cancels a sent offer.

**URL Parameters:**
- `id` (string): Offer ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Updated offer with status 'cancelled'

**Business Logic:**
- Only offer sender can cancel
- Must be in 'pending' status
- Changes status to 'cancelled'
- Notifies item owner
- Cannot cancel after acceptance/rejection

---

#### 8. Delete Offer
**DELETE** `/api/offers/:id`

Deletes an offer (admin only or specific conditions).

**URL Parameters:**
- `id` (string): Offer ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Soft delete
- Admin can delete any
- Users can delete own cancelled/rejected offers
- Cannot delete accepted offers
- Maintains audit trail

---

## Request System

### Base Path: `/api/requests`

Allows users to post requests for items they want to buy.

### Endpoints

#### 1. Create Request
**POST** `/api/requests`

Posts a request for a wanted item.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `title` (string, required): What user is looking for
- `description` (string, required): Detailed requirements
- `categoryId` (string, required): Category of wanted item
- `maxPrice` (number, optional): Maximum willing to pay
- `city` (string, optional): Desired city location
- `geoLat` (number, optional): Latitude coordinate
- `geoLng` (number, optional): Longitude coordinate

**Response:**
- Created request object

**Business Logic:**
- Creates request with 'active' status
- Matches against existing items automatically
- Sends notifications for matches
- Triggers `REQUEST_POSTED` gamification event
- Visible to all users
- Helps connect buyers with sellers

---

#### 2. Get All Requests
**GET** `/api/requests`

Retrieves all active requests.

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)
- `categoryId` (string, optional): Filter by category
- `search` (string, optional): Search in title/description

**Response:**
- Paginated list of requests

**Business Logic:**
- Public endpoint
- Shows only active requests
- Ordered by creation date
- Full-text search support
- Helps sellers find buyers

---

#### 3. Get My Requests
**GET** `/api/requests/my`

Retrieves authenticated user's requests.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)
- `status` (enum, optional): active, fulfilled, closed

**Response:**
- Paginated list of user's requests

**Business Logic:**
- Shows all statuses
- Includes match count
- Ordered by creation date
- Shows fulfillment status

---

#### 4. Get Request by ID
**GET** `/api/requests/:id`

Retrieves specific request details.

**URL Parameters:**
- `id` (string): Request ID

**Response:**
- Complete request object with matches

**Business Logic:**
- Public endpoint
- Shows requester information
- Includes matching items count
- Shows contact information to item owners

---

#### 5. Update Request
**PATCH** `/api/requests/:id`

Updates an existing request.

**URL Parameters:**
- `id` (string): Request ID

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body (all optional):**
- `title` (string)
- `description` (string)
- `maxPrice` (number)
- `categoryId` (string)

**Response:**
- Updated request object

**Business Logic:**
- Only owner can update
- Cannot update if fulfilled/closed
- Re-runs matching algorithm on update
- Notifies new matches

---

#### 6. Delete Request
**DELETE** `/api/requests/:id`

Deletes a request.

**URL Parameters:**
- `id` (string): Request ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Only owner can delete
- Soft delete
- Removes from public view
- Cancels match notifications

---

#### 7. Close Request
**POST** `/api/requests/:id/close`

Marks request as fulfilled/closed.

**URL Parameters:**
- `id` (string): Request ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Updated request with status 'fulfilled'

**Business Logic:**
- Only owner can close
- Changes status to 'fulfilled'
- Triggers `REQUEST_FULFILLED` gamification event
- Awards points to requester
- Removes from active listings

---

#### 8. Get Matching Items
**GET** `/api/requests/:id/matches`

Finds items matching a request.

**URL Parameters:**
- `id` (string): Request ID

**Query Parameters:**
- `limit` (number, optional, default: 10)

**Response:**
- Array of matching items

**Business Logic:**
- Matches by category
- Filters by max price if specified
- Location proximity matching
- Keyword matching in descriptions
- Ordered by relevance
- Only active items

---

## Real-time Chat System

### Base Path: `/api/chats`

Real-time messaging between users with WebSocket support.

### Endpoints

#### 1. Create or Get Chat
**POST** `/api/chats`

Creates a chat thread or returns existing one for an item.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `itemId` (string, required): Item to discuss
- `otherUserId` (string, required): Other user's ID (buyer or seller)

**Response:**
- Chat object (new or existing)

**Business Logic:**
- One chat per item and buyer-seller pair
- Returns existing chat if already created
- Automatically determines buyer and seller roles
- Both users must exist
- Item must exist
- Cannot chat with yourself
- System tracks unread counts separately for buyer and seller

---

#### 2. Get User's Chats
**GET** `/api/chats`

Retrieves all chats for authenticated user.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 20)

**Response:**
- Paginated list of chats with:
  - Other participant info
  - Last message preview
  - Unread count
  - Item details
  - Timestamps

**Business Logic:**
- Ordered by last message time
- Shows unread count per chat
- Includes participant online status
- Marks deleted chats

---

#### 3. Get Unread Count
**GET** `/api/chats/unread-count`

Gets total unread message count across all chats.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- `unreadCount` (number): Total unread messages

**Business Logic:**
- Fast aggregation query
- Used for notification badges
- Real-time via WebSocket

---

#### 4. Get Chat by ID
**GET** `/api/chats/:id`

Retrieves specific chat details.

**URL Parameters:**
- `id` (string): Chat ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Complete chat object with participants and item

**Business Logic:**
- Only participants can access
- Includes full item details
- Shows participant profiles
- 404 if unauthorized

---

#### 5. Send Message
**POST** `/api/chats/messages`

Sends a message in a chat (HTTP fallback, prefer WebSocket).

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `chatId` (string, required): Chat ID
- `body` (string, required): Message text
- `type` (enum, optional, default: 'text'): text, image, system
- `imageUrl` (string, optional): Image URL if type is 'image'

**Response:**
- Created message object

**Business Logic:**
- Must be chat participant (buyer or seller)
- Creates message with timestamp
- Increments unread count for recipient (buyer or seller specific)
- Sends real-time via WebSocket if enabled
- Creates notification if recipient offline
- Supports text, image, and system message types
- Updates chat's lastMsg and updatedAt fields
- Validates chat exists

---

#### 6. Get Chat Messages
**GET** `/api/chats/:chatId/messages`

Retrieves message history for a chat.

**URL Parameters:**
- `chatId` (string): Chat ID

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 50)
- `before` (string, optional): Message ID for pagination

**Response:**
- Paginated list of messages with:
  - Message content
  - Sender information
  - Read status
  - Timestamps
  - Type (text/image/system)

**Business Logic:**
- Only participants can access
- Ordered chronologically (oldest first)
- Cursor-based pagination support
- Excludes soft-deleted messages
- Shows read/unread status
- Includes system messages (offer accepted, etc.)

---

#### 7. Mark Messages as Read
**POST** `/api/chats/:chatId/read`

Marks all messages in a chat as read.

**URL Parameters:**
- `chatId` (string): Chat ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message with updated unread count

**Business Logic:**
- Marks all unread messages as read
- Updates last read timestamp
- Sends read receipt via WebSocket
- Decrements unread count
- Only marks messages sent to you

---

#### 8. Delete Message
**DELETE** `/api/chats/messages/:messageId`

Deletes a message (soft delete).

**URL Parameters:**
- `messageId` (string): Message ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Only sender can delete
- Soft delete (marks as deleted)
- Replaces content with "Message deleted"
- Cannot delete after 24 hours
- Notifies other participant via WebSocket
- System messages cannot be deleted

---

#### 9. Edit Message
**PATCH** `/api/chats/messages/:messageId`

Edits a message content.

**URL Parameters:**
- `messageId` (string): Message ID

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `content` (string, required): New message content

**Response:**
- Updated message object

**Business Logic:**
- Only sender can edit
- 15-minute edit window
- Marks as edited with timestamp
- Sends update via WebSocket
- Cannot edit deleted messages
- System messages cannot be edited

---

## Reporting System

### Base Path: `/api/reports`

Allows users to report inappropriate content, users, or messages.

### Endpoints

#### 1. Create Report
**POST** `/api/reports`

Submits a report for moderation.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `targetType` (enum, required): item, user, message
- `targetId` (string, required): ID of reported entity
- `reason` (string, required): Reason for report
- `description` (string, optional): Detailed description

**Response:**
- Created report object

**Business Logic:**
- One report per user-target pair
- Cannot report yourself
- Creates notification for admins
- Flags content for review
- Serious reports may auto-hide content
- Tracks reporter for abuse prevention
- Common reasons: spam, inappropriate, scam, etc.

---

#### 2. Get My Reports
**GET** `/api/reports/my`

Retrieves reports submitted by user.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)

**Response:**
- Paginated list of user's reports with status

**Business Logic:**
- Shows all reports by user
- Includes resolution status
- Shows admin actions taken
- Ordered by submission date

---

## Gamification System

The gamification system rewards user engagement through points, badges, and challenges. It uses an event-driven architecture where user actions trigger game events that award points and unlock badges.

### Points System

#### Base Path: `/api/points`

#### Public Endpoints

##### 1. Get Leaderboard
**GET** `/api/points/leaderboard`

Retrieves top users by points.

**Query Parameters:**
- `limit` (number, optional, default: 10)
- `period` (enum, optional): all_time, monthly, weekly

**Response:**
- Array of users with:
  - User information
  - Total points
  - Rank
  - Badge count

**Business Logic:**
- Calculates total earned points
- Subtracts spent points
- Ordered by total points descending
- Filters by time period if specified
- Public endpoint for competition visibility

---

##### 2. Get Redemption Costs
**GET** `/api/points/costs`

Retrieves point costs for redeemable benefits.

**Response:**
- Array of redeemable items with:
  - Benefit name
  - Point cost
  - Description

**Business Logic:**
- Lists all point redemption options
- Examples: Feature item (500 pts), Badge unlock (1000 pts)
- Public endpoint for transparency

---

#### User Endpoints

##### 3. Get Points Balance
**GET** `/api/points/balance`

Gets authenticated user's current points balance.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- `balance` (number): Total available points
- `totalEarned` (number): Lifetime earned
- `totalSpent` (number): Lifetime spent
- `rank` (number): User's leaderboard position

**Business Logic:**
- Calculates from Point transactions
- Balance = earned - spent + bonuses - penalties
- Includes user ranking

---

##### 4. Get Points History
**GET** `/api/points/history`

Retrieves user's point transaction history.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 20)
- `type` (enum, optional): earned, spent, bonus, penalty

**Response:**
- Paginated list of transactions with:
  - Amount
  - Type
  - Reason
  - Related entity (item, offer, etc.)
  - Timestamp

**Business Logic:**
- Ordered chronologically (newest first)
- Shows all point changes
- Includes context (what action earned/spent points)
- Filterable by transaction type

---

##### 5. Redeem Points
**POST** `/api/points/redeem`

Spends points to unlock benefits.

**Request Headers:**
- `Authorization`: Bearer access token

**Request Body:**
- `benefitType` (string, required): Type of benefit
- `targetId` (string, optional): Related entity ID (e.g., item to feature)

**Response:**
- Transaction object and updated balance

**Business Logic:**
- Validates sufficient balance
- Deducts points
- Applies benefit (e.g., features item, unlocks badge)
- Creates 'spent' transaction
- Cannot be undone
- Examples: Feature item, unlock exclusive badge, boost listing

---

#### Admin Endpoints

##### 6. Add Points (Admin)
**POST** `/api/points/admin/add`

Manually adds points to a user.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `userId` (string, required): Target user
- `amount` (number, required): Points to add
- `reason` (string, required): Reason for addition

**Response:**
- Created transaction

**Business Logic:**
- Admin only
- Creates 'bonus' type transaction
- Used for rewards, compensation, contests
- Logs in audit trail

---

##### 7. Deduct Points (Admin)
**POST** `/api/points/admin/deduct`

Manually deducts points from a user.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `userId` (string, required): Target user
- `amount` (number, required): Points to deduct
- `reason` (string, required): Reason for deduction

**Response:**
- Created transaction

**Business Logic:**
- Admin only
- Creates 'penalty' type transaction
- Used for violations, reversals
- Can result in negative balance
- Logs in audit trail

---

##### 8. Get User Balance (Admin)
**GET** `/api/points/admin/user/:userId/balance`

Gets any user's points balance.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- User's complete points data

**Business Logic:**
- Admin only
- Shows detailed breakdown
- Used for admin dashboard

---

##### 9. Get User History (Admin)
**GET** `/api/points/admin/user/:userId/history`

Gets any user's points transaction history.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- Same as user history endpoint

**Response:**
- User's complete transaction history

**Business Logic:**
- Admin only
- Used for investigation and support

---

### Badge System

#### Base Path: `/api/badges`

#### Public Endpoints

##### 1. Get All Badges
**GET** `/api/badges`

Retrieves all available badges.

**Response:**
- Array of badges with:
  - Name and description
  - Icon/image
  - Type (auto, redeemable, challenge)
  - Unlock criteria
  - Rarity level

**Business Logic:**
- Public endpoint
- Shows all badges in system
- Indicates how to earn each badge
- Displays unlock requirements

---

##### 2. Get User's Badges
**GET** `/api/badges/user/:userId`

Retrieves badges earned by a specific user.

**URL Parameters:**
- `userId` (string): User ID

**Response:**
- Array of earned badges with:
  - Badge information
  - Earned timestamp
  - Earned count (for repeatable badges)

**Business Logic:**
- Public endpoint
- Shows user achievements
- Ordered by earn date
- Displays on user profile

---

#### User Endpoints

##### 3. Get My Badges
**GET** `/api/badges/my-badges`

Retrieves authenticated user's badges.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Array of earned badges with progress on locked badges

**Business Logic:**
- Shows earned badges
- Shows progress toward unearned badges
- Indicates redeemable badges available
- Sorts by rarity and earn date

---

#### Admin Endpoints

##### 4. Create Badge (Admin)
**POST** `/api/badges/admin`

Creates a new badge.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `name` (string, required): Badge name
- `description` (string, required): What it represents
- `icon` (string, required): Badge image URL
- `type` (enum, required): auto, redeemable, challenge
- `pointCost` (number, optional): Cost to redeem (if redeemable)

**Response:**
- Created badge object

**Business Logic:**
- Admin only
- Creates new badge in system
- Type determines unlock mechanism
- Auto badges awarded by rules
- Redeemable badges bought with points
- Challenge badges earned from challenges

---

##### 5. Get All Users with Badges (Admin)
**GET** `/api/badges/admin/users-with-badges`

Retrieves all users and their badge collections.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Array of users with badge counts and recent badges

**Business Logic:**
- Admin only
- Dashboard view of badge distribution
- Shows engagement metrics

---

##### 6. Get Badge by ID (Admin)
**GET** `/api/badges/admin/:badgeId`

Retrieves detailed badge information.

**URL Parameters:**
- `badgeId` (string): Badge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete badge data with:
  - All details
  - Total awarded count
  - User list who earned it

**Business Logic:**
- Admin only
- Shows badge performance
- Used for analytics

---

##### 7. Update Badge (Admin)
**PUT** `/api/badges/admin/:badgeId`

Updates badge details.

**URL Parameters:**
- `badgeId` (string): Badge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- Any badge field to update

**Response:**
- Updated badge object

**Business Logic:**
- Admin only
- Can update name, description, icon, cost
- Cannot change type after creation
- Updates apply to future earners only

---

##### 8. Delete Badge (Admin)
**DELETE** `/api/badges/admin/:badgeId`

Deletes a badge.

**URL Parameters:**
- `badgeId` (string): Badge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Admin only
- Soft delete
- Keeps user badge records
- Badge no longer earnable
- Displayed as "retired" on profiles

---

### Challenge System

#### Base Path: `/api/challenges`

#### 1. Get Active Challenges
**GET** `/api/challenges`

Retrieves all currently active challenges.

**Response:**
- Array of challenges with:
  - Title and description
  - Target goal (e.g., "Post 5 items")
  - Start and end dates
  - Rewards (points, badges)
  - User's progress (if authenticated)

**Business Logic:**
- Shows only active challenges (within date range)
- Includes user progress if logged in
- Public endpoint
- Ordered by end date

---

#### 2. Get My Challenge Progress
**GET** `/api/challenges/my-progress`

Retrieves user's progress on all challenges.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Array of challenges with:
  - Challenge details
  - Current progress
  - Completion percentage
  - Rewards earned
  - Time remaining

**Business Logic:**
- Shows all active challenges
- Displays progress for each
- Indicates completed challenges
- Shows upcoming rewards

---

### Gamification Events

The system automatically awards points and badges based on these events:

1. **USER_REGISTERED** - Welcome bonus points
2. **EMAIL_VERIFIED** - Email verification reward
3. **USER_LOGIN** - Login bonus (can have daily limits)
4. **ITEM_POSTED** - Points for creating item
5. **ITEM_CLOSED** - Points for successful sale
6. **ITEM_FEATURED** - Bonus for featured item
7. **OFFER_MADE** - Points for making offer
8. **OFFER_ACCEPTED** - Points when offer accepted
9. **OFFER_REJECTED** - Points for offer being rejected
10. **RATING_RECEIVED** - Points based on rating value
11. **REQUEST_FULFILLED** - Points for completing request
12. **PROFILE_COMPLETED** - Points for full profile
13. **REFERRAL_MADE** - Points for making a referral
14. **REFERRAL_COMPLETED** - Points for successful referral completion

Each event has configurable point rules in the admin panel.

---

## Notification System

### Base Path: `/api/notifications`

In-app notification system for user alerts and updates.

### Endpoints

#### 1. Get Notifications
**GET** `/api/notifications`

Retrieves user's notifications.

**Request Headers:**
- `Authorization`: Bearer access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 20)
- `read` (boolean, optional): Filter by read status

**Response:**
- Paginated list of notifications with:
  - Type (message, offer, rating, etc.)
  - Title and body
  - Related entity data
  - Read status
  - Timestamp

**Business Logic:**
- Ordered by creation date (newest first)
- Filterable by read/unread
- Includes deep links to related content
- Auto-expires after 30 days

---

#### 2. Get Unread Count
**GET** `/api/notifications/unread-count`

Gets count of unread notifications.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- `unreadCount` (number): Total unread notifications

**Business Logic:**
- Fast count query
- Used for notification badges
- Real-time via WebSocket

---

#### 3. Mark All as Read
**PATCH** `/api/notifications/read-all`

Marks all notifications as read.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message with count updated

**Business Logic:**
- Bulk update all unread to read
- Resets unread count to 0
- Common action for clearing inbox

---

#### 4. Mark Notification as Read
**PATCH** `/api/notifications/:id/read`

Marks specific notification as read.

**URL Parameters:**
- `id` (string): Notification ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Updated notification object

**Business Logic:**
- Sets read to true
- Records read timestamp
- Decrements unread count

---

#### 5. Delete Read Notifications
**DELETE** `/api/notifications/read`

Deletes all read notifications.

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message with count deleted

**Business Logic:**
- Bulk deletes only read notifications
- Keeps unread notifications
- Cleanup action for inbox management

---

#### 6. Delete Notification
**DELETE** `/api/notifications/:id`

Deletes a specific notification.

**URL Parameters:**
- `id` (string): Notification ID

**Request Headers:**
- `Authorization`: Bearer access token

**Response:**
- Success message

**Business Logic:**
- Soft delete
- Only owner can delete
- Removes from notification list

---

## Admin CRM System

Comprehensive admin panel for platform management, analytics, and moderation.

### Dashboard Analytics

#### Base Path: `/api/admin/crm/dashboard`

All endpoints require admin authentication.

#### 1. Get Platform Statistics
**GET** `/api/admin/crm/dashboard/stats`

Retrieves overall platform statistics.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- `totalUsers` (number): Total registered users
- `activeUsers` (number): Users active in last 30 days
- `totalItems` (number): All items
- `activeItems` (number): Currently active items
- `pendingItems` (number): Awaiting approval
- `totalOffers` (number): All offers made
- `pendingOffers` (number): Offers awaiting response
- `totalChats` (number): Chat threads created
- `totalMessages` (number): Messages sent
- `reportedItems` (number): Flagged items
- `suspendedUsers` (number): Currently suspended users

**Business Logic:**
- Real-time aggregation
- Dashboard overview metrics
- Admin only
- Cached for 5 minutes

---

#### 2. Get Growth Analytics
**GET** `/api/admin/crm/dashboard/growth`

Retrieves growth metrics over time.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `period` (enum, optional, default: 'monthly'): daily, weekly, monthly

**Response:**
- Time-series data for:
  - New user registrations
  - New item listings
  - Offer activity
  - Chat messages
  - Points earned

**Business Logic:**
- Grouped by time period
- Shows trends and growth rates
- Compares to previous period
- Used for charts/graphs

---

#### 3. Get Recent Activity
**GET** `/api/admin/crm/dashboard/activity`

Retrieves recent platform activity feed.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `limit` (number, optional, default: 20)

**Response:**
- Array of recent events:
  - User registrations
  - Item approvals/rejections
  - Reports submitted
  - Admin actions

**Business Logic:**
- Real-time activity stream
- Ordered by timestamp
- Shows last N events
- Used for monitoring dashboard

---

#### 4. Get Top Users
**GET** `/api/admin/crm/dashboard/top-users`

Retrieves top performing users.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `metric` (enum, optional, default: 'reputation'): reputation, items, points
- `limit` (number, optional, default: 10)

**Response:**
- Array of top users by selected metric

**Business Logic:**
- Ranks users by metric
- Shows engagement leaders
- Used for identifying power users

---

#### 5. Get Category Statistics
**GET** `/api/admin/crm/dashboard/categories`

Retrieves statistics for each category.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Array of categories with:
  - Item counts
  - Active items
  - Growth rate
  - Average price

**Business Logic:**
- Shows category performance
- Identifies popular categories
- Helps content planning

---

### User Management

#### Base Path: `/api/admin/crm/users`

All endpoints require admin authentication.

#### 1. Get All Users
**GET** `/api/admin/crm/users`

Retrieves all users with filters.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 20)
- `search` (string, optional): Search by name/email
- `role` (enum, optional): user, admin
- `emailVerified` (boolean, optional): Filter by verification
- `suspended` (boolean, optional): Filter by suspension

**Response:**
- Paginated list of users with:
  - All user details
  - Statistics (items, offers, points)
  - Suspension status
  - Last login

**Business Logic:**
- Full user database view
- Multi-field search
- Various filters
- Ordered by registration date

---

#### 2. Get User Details
**GET** `/api/admin/crm/users/:userId`

Retrieves detailed information for specific user.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete user profile with:
  - Personal information
  - All statistics
  - Recent activity
  - Suspension history
  - Admin notes

**Business Logic:**
- Admin view of user
- Shows sensitive information
- Used for investigation

---

#### 3. Get User Activity
**GET** `/api/admin/crm/users/:userId/activity`

Retrieves user's activity timeline.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)

**Response:**
- Timeline of user actions:
  - Items posted
  - Offers made/received
  - Messages sent
  - Reports filed/received
  - Points earned/spent

**Business Logic:**
- Chronological activity log
- Shows all user interactions
- Used for behavior analysis

---

#### 4. Suspend User
**POST** `/api/admin/crm/users/:userId/suspend`

Suspends a user account.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `reason` (string, required): Suspension reason
- `duration` (number, optional): Days (null = permanent)
- `notes` (string, optional): Internal notes

**Response:**
- Suspension record

**Business Logic:**
- Prevents user from logging in
- Hides user's items
- Cancels pending offers
- Creates suspension record
- Logs in audit trail
- Sends notification to user

---

#### 5. Unsuspend User
**POST** `/api/admin/crm/users/:userId/unsuspend`

Removes suspension from user account.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Restores account access
- Reactivates items
- Updates suspension record
- Logs in audit trail
- Sends notification to user

---

#### 6. Update User Role
**PATCH** `/api/admin/crm/users/:userId/role`

Changes user's role (user/admin).

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `role` (enum, required): user, admin

**Response:**
- Updated user object

**Business Logic:**
- Promotes/demotes user
- Admin only
- Logs in audit trail
- Requires super admin for safety

---

#### 7. Delete User
**DELETE** `/api/admin/crm/users/:userId`

Permanently deletes a user account.

**URL Parameters:**
- `userId` (string): User ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Soft delete with anonymization
- Removes personal data (GDPR)
- Keeps transaction history
- Cannot be undone
- Requires confirmation
- Logs in audit trail

---

### Content Moderation

#### Base Path: `/api/admin/crm/content`

All endpoints require admin authentication.

#### 1. Get Flagged Items
**GET** `/api/admin/crm/content/flagged`

Retrieves items flagged by reports.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)

**Response:**
- Paginated list of reported items with:
  - Item details
  - Report count
  - Report reasons
  - Reporter information

**Business Logic:**
- Shows items with reports
- Ordered by report count
- Priority moderation queue
- Used for content review

---

#### 2. Get All Items (Admin View)
**GET** `/api/admin/crm/content/items`

Retrieves all items with admin filters.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)
- `status` (enum, optional): pending, active, closed, reported
- `search` (string, optional)

**Response:**
- Paginated list of all items

**Business Logic:**
- Shows items in all statuses
- Includes pending approval
- Full search capability
- Bulk actions available

---

#### 3. Approve Item
**POST** `/api/admin/crm/content/:itemId/approve`

Approves a pending item.

**URL Parameters:**
- `itemId` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Updated item with status 'active'

**Business Logic:**
- Changes status pending → active
- Item becomes publicly visible
- Sends approval notification to owner
- Triggers `ITEM_APPROVED` event (awards points)
- Logs in audit trail

---

#### 4. Remove Item
**POST** `/api/admin/crm/content/:itemId/remove`

Removes item for policy violation.

**URL Parameters:**
- `itemId` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `reason` (string, required): Removal reason

**Response:**
- Success message

**Business Logic:**
- Changes status to 'reported'
- Hides from public view
- Sends notification to owner with reason
- Logs in audit trail
- May suspend user if repeated violations

---

#### 5. Toggle Featured Status
**PATCH** `/api/admin/crm/content/:itemId/feature`

Features or unfeatures an item.

**URL Parameters:**
- `itemId` (string): Item ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Updated item

**Business Logic:**
- Toggles isFeatured flag
- Featured items shown prominently
- Sends notification to owner
- Logs in audit trail

---

### Reports Management

#### Base Path: `/api/admin/crm/reports`

All endpoints require admin authentication.

#### 1. Get Report Statistics
**GET** `/api/admin/crm/reports/statistics`

Retrieves report statistics.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- `totalReports` (number): All reports
- `pendingReports` (number): Unresolved
- `resolvedReports` (number): Resolved
- `reportsByType` (object): Count by type (item/user/message)
- `reportsByReason` (object): Count by reason

**Business Logic:**
- Overview of moderation work
- Shows pending queue size
- Identifies common issues

---

#### 2. Get All Reports
**GET** `/api/admin/crm/reports`

Retrieves all reports with filtering.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)
- `status` (enum, optional): pending, resolved, rejected
- `targetType` (enum, optional): item, user, message

**Response:**
- Paginated list of reports with:
  - Reporter information
  - Target details
  - Reason and description
  - Status and resolution
  - Timestamps

**Business Logic:**
- Shows all reports
- Ordered by creation date
- Filterable by status and type
- Used for moderation queue

---

#### 3. Get Report Details
**GET** `/api/admin/crm/reports/:reportId`

Retrieves detailed report information.

**URL Parameters:**
- `reportId` (string): Report ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete report with:
  - Full target entity details
  - Reporter history
  - Related reports
  - Admin notes

**Business Logic:**
- Deep dive into report
- Shows context for decision
- Used for investigation

---

#### 4. Resolve Report
**POST** `/api/admin/crm/reports/:reportId/resolve`

Resolves a report with action taken.

**URL Parameters:**
- `reportId` (string): Report ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `action` (enum, required): content_removed, user_warned, user_suspended, no_action
- `notes` (string, optional): Admin notes

**Response:**
- Resolved report object

**Business Logic:**
- Marks report as resolved
- Executes chosen action (remove content, suspend user, etc.)
- Notifies reporter of outcome
- Logs in audit trail
- Updates target entity status

---

#### 5. Reject Report
**POST** `/api/admin/crm/reports/:reportId/reject`

Rejects a report as invalid.

**URL Parameters:**
- `reportId` (string): Report ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `reason` (string, optional): Rejection reason

**Response:**
- Updated report

**Business Logic:**
- Marks report as rejected
- No action taken on target
- Notifies reporter
- Logs in audit trail
- Tracks false reports

---

### Audit Logs

#### Base Path: `/api/admin/crm/audit-logs`

#### 1. Get Audit Logs
**GET** `/api/admin/crm/audit-logs`

Retrieves all admin actions.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Query Parameters:**
- `page` (number, optional)
- `limit` (number, optional)
- `adminId` (string, optional): Filter by admin
- `action` (string, optional): Filter by action type
- `startDate` (string, optional): Date range start
- `endDate` (string, optional): Date range end

**Response:**
- Paginated list of audit logs with:
  - Admin who performed action
  - Action type (approve, suspend, delete, etc.)
  - Target entity and ID
  - Timestamp
  - IP address
  - Details/notes

**Business Logic:**
- Complete admin activity log
- Ordered chronologically
- Filterable by admin, action, date
- Immutable records
- Used for accountability and compliance
- Shows before/after values for updates

---

### Admin Gamification Management

#### Base Path: `/api/admin/gamification`

All endpoints require admin authentication.

#### Point Rules

##### 1. Create Point Rule
**POST** `/api/admin/gamification/point-rules`

Creates a new point earning rule.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `eventType` (enum, required): Game event type
- `points` (number, required): Points to award
- `maxDaily` (number, optional): Daily limit
- `description` (string, optional): Rule description

**Response:**
- Created point rule

**Business Logic:**
- Defines point award for event
- Can set daily limits
- Multiple rules per event (conditional)
- Active immediately upon creation

---

##### 2. Get All Point Rules
**GET** `/api/admin/gamification/point-rules`

Retrieves all point rules.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Array of all point rules with statistics

**Business Logic:**
- Shows all point configurations
- Includes usage statistics
- Used for balancing economy

---

##### 3. Get Point Rule
**GET** `/api/admin/gamification/point-rules/:id`

Retrieves specific point rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete rule details with statistics

---

##### 4. Update Point Rule
**PATCH** `/api/admin/gamification/point-rules/:id`

Updates a point rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- Any rule field to update

**Response:**
- Updated rule

**Business Logic:**
- Modifies existing rule
- Changes apply to future events only
- Does not retroactively change points

---

##### 5. Delete Point Rule
**DELETE** `/api/admin/gamification/point-rules/:id`

Deletes a point rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Removes rule
- Event will no longer award points
- Keeps historical transactions

---

##### 6. Toggle Point Rule
**PATCH** `/api/admin/gamification/point-rules/:id/toggle`

Enables/disables a point rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Updated rule

**Business Logic:**
- Toggles active status
- Disabled rules don't award points
- Can re-enable anytime
- Used for temporary adjustments

---

#### Badge Rules

##### 1. Create Badge Rule
**POST** `/api/admin/gamification/badge-rules`

Creates automatic badge award rule.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `badgeId` (string, required): Badge to award
- `criteria` (object, required): Unlock criteria
  - Example: `{ "itemsPosted": 10 }` awards after 10 items
- `description` (string, optional): Rule description

**Response:**
- Created badge rule

**Business Logic:**
- Defines automatic badge awards
- Criteria evaluated on user actions
- Can be complex (multiple conditions)
- Awards badge when criteria met

---

##### 2. Get All Badge Rules
**GET** `/api/admin/gamification/badge-rules`

Retrieves all badge rules.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Array of all badge rules

---

##### 3. Get Badge Rule
**GET** `/api/admin/gamification/badge-rules/:id`

Retrieves specific badge rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete rule details

---

##### 4. Update Badge Rule
**PATCH** `/api/admin/gamification/badge-rules/:id`

Updates a badge rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- Any rule field to update

**Response:**
- Updated rule

---

##### 5. Delete Badge Rule
**DELETE** `/api/admin/gamification/badge-rules/:id`

Deletes a badge rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

---

##### 6. Toggle Badge Rule
**PATCH** `/api/admin/gamification/badge-rules/:id/toggle`

Enables/disables a badge rule.

**URL Parameters:**
- `id` (string): Rule ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Updated rule

---

#### Challenges

##### 1. Create Challenge
**POST** `/api/admin/gamification/challenges`

Creates a new challenge.

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `title` (string, required): Challenge name
- `description` (string, required): What to do
- `targetType` (string, required): What to track (e.g., 'itemsPosted')
- `targetValue` (number, required): Goal amount
- `startDate` (date, required): Challenge start
- `endDate` (date, required): Challenge end
- `pointReward` (number, optional): Points on completion
- `badgeReward` (string, optional): Badge ID to award

**Response:**
- Created challenge

**Business Logic:**
- Creates time-limited challenge
- Tracks user progress automatically
- Awards rewards on completion
- Can be weekly, monthly, or custom duration

---

##### 2. Get All Challenges
**GET** `/api/admin/gamification/challenges`

Retrieves all challenges (past and active).

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Array of challenges with participation statistics

---

##### 3. Get Challenge
**GET** `/api/admin/gamification/challenges/:id`

Retrieves specific challenge.

**URL Parameters:**
- `id` (string): Challenge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Complete challenge details

---

##### 4. Update Challenge
**PATCH** `/api/admin/gamification/challenges/:id`

Updates a challenge.

**URL Parameters:**
- `id` (string): Challenge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- Any challenge field to update

**Response:**
- Updated challenge

**Business Logic:**
- Can only update future/active challenges
- Cannot change past challenges
- Updates affect all participants

---

##### 5. Delete Challenge
**DELETE** `/api/admin/gamification/challenges/:id`

Deletes a challenge.

**URL Parameters:**
- `id` (string): Challenge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- Success message

**Business Logic:**
- Can only delete future challenges
- Cannot delete active/completed challenges
- Removes participant progress

---

##### 6. Get Challenge Statistics
**GET** `/api/admin/gamification/challenges/:id/stats`

Retrieves challenge participation statistics.

**URL Parameters:**
- `id` (string): Challenge ID

**Request Headers:**
- `Authorization`: Bearer admin access token

**Response:**
- `totalParticipants` (number)
- `completedCount` (number)
- `averageProgress` (number)
- `topParticipants` (array): Leaderboard

**Business Logic:**
- Shows challenge performance
- Identifies engagement levels
- Used for future planning

---

##### 7. Clone Challenge
**POST** `/api/admin/gamification/challenges/:id/clone`

Clones a challenge for new time period.

**URL Parameters:**
- `id` (string): Challenge ID to clone

**Request Headers:**
- `Authorization`: Bearer admin access token

**Request Body:**
- `startDate` (date, required): New start date
- `endDate` (date, required): New end date

**Response:**
- New challenge object

**Business Logic:**
- Copies challenge structure
- Sets new dates
- Resets participant progress
- Useful for recurring weekly/monthly challenges

---

## File Upload System

### Base Path: `/api/upload`

Handles image uploads to AWS S3 with optimization.

### Endpoints

#### 1. Upload Single Image
**POST** `/api/upload/image`

Uploads a single image to S3.

**Request Headers:**
- `Authorization`: Bearer access token
- `Content-Type`: multipart/form-data

**Request Body:**
- `image` (file, required): Image file (JPG, PNG, WebP)

**Response:**
- `url` (string): S3 URL of uploaded image
- `key` (string): S3 object key

**Business Logic:**
- Accepts image files up to 5MB
- Optimizes with Sharp (resize, compress)
- Uploads to S3 with unique filename
- Returns public URL
- Supports JPG, PNG, WebP formats

---

#### 2. Upload Multiple Images
**POST** `/api/upload/images`

Uploads multiple images to S3.

**Request Headers:**
- `Authorization`: Bearer access token
- `Content-Type`: multipart/form-data

**Request Body:**
- `images` (files, required): Array of image files (max 10)

**Response:**
- Array of uploaded image objects with URLs and keys

**Business Logic:**
- Batch upload up to 10 images
- Each image optimized individually
- Parallel S3 uploads
- Returns array of URLs
- Used for item listings

---

## WebSocket Events

The platform uses Socket.IO for real-time communication.

### Connection

**Event**: `connection`

Establishes WebSocket connection.

**Client Emits:**
- Token in handshake auth or query

**Server Responds:**
- `connected` event with user ID

**Business Logic:**
- Authenticates via JWT token
- Joins user to personal room
- Tracks online status
- Enables real-time features

---

### Chat Events

#### Join Chat Room
**Client → Server**: `join_chat`

**Payload:**
- `chatId` (string): Chat ID to join

**Server → Client**: `joined_chat`

**Payload:**
- `chatId` (string)
- `participants` (array): User IDs in chat

**Business Logic:**
- User joins chat room
- Receives all subsequent messages
- Notifies other participant

---

#### Leave Chat Room
**Client → Server**: `leave_chat`

**Payload:**
- `chatId` (string): Chat ID to leave

**Server → Client**: `left_chat`

**Payload:**
- `chatId` (string)

**Business Logic:**
- User leaves chat room
- Stops receiving messages
- Updates online status

---

#### Send Message
**Client → Server**: `send_message`

**Payload:**
- `chatId` (string): Target chat
- `body` (string): Message text
- `type` (enum, optional): text, image, system
- `imageUrl` (string, optional): Image URL if type is image

**Server → Client**: `message_sent` (confirmation)

**Payload:**
- Created message object

**Server → Other Client**: `new_message`

**Payload:**
- Complete message with sender info

**Business Logic:**
- Validates chat membership
- Saves message to database
- Emits to all clients in chat room (including sender on other devices)
- If recipient is online but not in the chat room, sends notification event
- If recipient is offline, creates in-app notification
- Updates chat's unread count for specific participant (buyer or seller)
- Updates chat's lastMsg and updatedAt fields

---

#### New Message Notification
**Server → Client**: `new_message_notification`

**Payload:**
- `chatId` (string)
- `message` (object): Message preview
- `sender` (object): Sender info

**Business Logic:**
- Sent when user not in chat room
- Creates push notification
- Updates chat list with badge

---

#### Typing Indicator
**Client → Server**: `typing`

**Payload:**
- `chatId` (string)
- `isTyping` (boolean)

**Server → Other Client**: `user_typing`

**Payload:**
- `chatId` (string)
- `userId` (string): Who is typing
- `isTyping` (boolean)

**Business Logic:**
- Shows "User is typing..." indicator
- Auto-clears after 3 seconds
- Only sent to chat participants

---

#### Mark Messages Read
**Client → Server**: `mark_read`

**Payload:**
- `chatId` (string)

**Server → Other Client**: `messages_read`

**Payload:**
- `chatId` (string)
- `userId` (string): Who read
- `readAt` (timestamp)

**Server → Sender**: `marked_read` (confirmation)

**Business Logic:**
- Marks all unread messages as read
- Shows read receipts (double check marks)
- Updates unread count

---

#### Check Online Status
**Client → Server**: `check_online`

**Payload:**
- `userIds` (array): User IDs to check

**Server → Client**: `online_statuses`

**Payload:**
- `statuses` (array): Array of objects with:
  - `userId` (string): User ID
  - `isOnline` (boolean): Online status
- `timestamp` (string): Response timestamp

**Business Logic:**
- Checks if users connected via WebSocket
- Returns online/offline status
- Used for presence indicators

---

#### User Online/Offline
**Server → Clients**: `user_online` / `user_offline`

**Payload:**
- `userId` (string): User who changed status

**Business Logic:**
- Broadcast when user connects/disconnects
- Updates presence indicators
- Sent to relevant users (chat participants)

---

### Error Events

**Server → Client**: `error`

**Payload:**
- `message` (string): Error description
- `code` (string, optional): Error code

**Business Logic:**
- Sent on WebSocket errors
- Invalid chat access
- Authentication failures
- Rate limit exceeded

---

## Security & Best Practices

### Authentication & Authorization
- JWT tokens with short expiration (15 min access, 7 day refresh)
- Token blacklisting on logout
- Password hashing with bcrypt (10 rounds)
- Email verification required for full features
- Role-based access control (user/admin)
- User suspension checking on protected routes

### Rate Limiting
- Global: 100 requests per 15 minutes per IP
- Authentication endpoints: 5 requests per 15 minutes
- File uploads: 10 requests per 15 minutes
- Strict endpoints: 3 requests per 15 minutes
- WebSocket: 100 events per minute per connection

### Input Validation
- Zod schemas for all request bodies
- SQL injection prevention via Prisma ORM
- XSS prevention through content sanitization
- File upload validation (type, size)
- Email format validation
- URL validation for links

### Data Privacy
- Passwords never exposed in responses
- Sensitive data excluded from public endpoints
- GDPR-compliant user deletion
- Personal data encryption at rest
- Secure session management

### API Response Format
All endpoints follow standardized response structure:

**Success Response:**
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

### Pagination
- Default: 10 items per page
- Maximum: 100 items per page
- Cursor-based pagination for real-time data
- Offset-based pagination for static data

### CORS Configuration
- Configured for mobile app origins
- Supports credentials (cookies, auth headers)
- Preflight request caching

### Error Handling
- Global error handler
- Structured error responses
- Error logging with Pino
- Stack traces in development only

---

## Deployment & Configuration

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret for JWT signing
- `JWT_REFRESH_SECRET`: Secret for refresh tokens
- `AWS_ACCESS_KEY_ID`: AWS credentials
- `AWS_SECRET_ACCESS_KEY`: AWS credentials
- `AWS_S3_BUCKET`: S3 bucket name
- `AWS_REGION`: AWS region
- `EMAIL_FROM`: Sender email address
- `RESEND_API_KEY`: Email service API key
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)
- `CORS_ORIGIN`: Allowed origins for CORS

### Database Setup
1. Install PostgreSQL
2. Run Prisma migrations: `npx prisma migrate deploy`
3. Generate Prisma client: `npx prisma generate`
4. Seed database (optional): `npm run seed`

### Server Health Check
**GET** `/health`

Returns server status and database connection.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z",
  "database": "connected"
}
```

---

## Summary

Mohtaaj is a feature-rich marketplace platform providing:

1. **Core Marketplace**: Item listings, categories, search, favorites
2. **Communication**: Real-time chat with typing indicators and read receipts
3. **Negotiation**: Offer system for price negotiation
4. **Discovery**: Request system for wanted items
5. **Engagement**: Points, badges, challenges gamification
6. **Moderation**: Comprehensive admin CRM for content and user management
7. **Analytics**: Dashboard with platform statistics and growth metrics
8. **Security**: Multi-layer authentication, rate limiting, input validation
9. **Scalability**: WebSocket for real-time, S3 for media, PostgreSQL for data

The platform is production-ready with robust error handling, comprehensive logging, and scalable architecture suitable for mobile applications.

---

*End of Documentation*