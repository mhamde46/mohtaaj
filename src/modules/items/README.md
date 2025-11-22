# Items Module

This module handles all item-related operations for the Mohtaaj marketplace platform.

## Features

- **CRUD Operations**: Create, Read, Update, Delete items
- **Advanced Search**: Full-text search on title and description
- **Pagination**: Configurable page size with metadata
- **Filtering**: Multiple filter options (category, condition, status, city, price type)
- **Sorting**: Sort by created date, views, favorites count, or title
- **Geolocation**: Location-based filtering with latitude/longitude bounds
- **Featured Items**: Admin can feature items for promotion
- **View Tracking**: Automatic view count increment
- **Similar Items**: Recommendations based on category and location
- **User Items**: Get all items by a specific user
- **Category Browse**: Browse items by category

## Endpoints

### Public Endpoints

#### Get All Items (with filters)
```http
GET /api/items
```

**Query Parameters:**
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20, max: 100): Items per page
- `category` (optional): Filter by category (electronics, furniture, clothing, etc.)
- `condition` (optional): Filter by condition (new, like_new, good, fair, poor)
- `status` (optional): Filter by status (active, closed, reported)
- `city` (optional): Filter by city (case-insensitive)
- `isFree` (optional): Filter free items (true/false)
- `isFeatured` (optional): Filter featured items (true/false)
- `search` (optional): Search in title and description
- `sortBy` (optional, default: createdAt): Sort field (createdAt, views, favoritesCount, title)
- `sortOrder` (optional, default: desc): Sort order (asc, desc)
- `minLat`, `maxLat`, `minLng`, `maxLng` (optional): Geolocation bounds

**Example:**
```bash
curl "http://localhost:3000/api/items?category=electronics&city=Damascus&isFree=true&page=1&limit=20"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "ownerId": "uuid",
        "title": "iPhone 12 Pro",
        "description": "Gently used iPhone in excellent condition",
        "category": "electronics",
        "condition": "like_new",
        "images": ["url1", "url2"],
        "city": "Damascus",
        "geoLat": "33.5138",
        "geoLng": "36.2765",
        "isFree": true,
        "isFeatured": false,
        "status": "active",
        "views": 150,
        "favoritesCount": 12,
        "createdAt": "2025-01-01T00:00:00.000Z",
        "closedAt": null,
        "owner": {
          "id": "uuid",
          "name": "John Doe",
          "avatarUrl": "url",
          "ratingAvg": "4.85",
          "reputationScore": 250
        },
        "_count": {
          "chats": 5,
          "offers": 3,
          "favorites": 12
        }
      }
    ],
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

#### Get Single Item
```http
GET /api/items/:id
```

**Note:** This endpoint automatically increments the view count.

#### Get Featured Items
```http
GET /api/items/featured?limit=10
```

#### Get Items by Category
```http
GET /api/items/category/:category?page=1&limit=20
```

**Categories:**
- electronics
- furniture
- clothing
- books
- toys
- sports
- home
- garden
- automotive
- other

#### Get Similar Items
```http
GET /api/items/:id/similar?limit=5
```

Returns items with the same category and city.

#### Get User's Items
```http
GET /api/items/user/:userId?page=1&limit=20&status=active
```

### Private Endpoints (Require Authentication)

#### Create Item
```http
POST /api/items
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "iPhone 12 Pro",
  "description": "Gently used iPhone in excellent condition",
  "category": "electronics",
  "condition": "like_new",
  "images": ["url1", "url2"],
  "city": "Damascus",
  "geoLat": 33.5138,
  "geoLng": 36.2765,
  "isFree": true
}
```

**Validation:**
- `title`: 3-200 characters
- `description`: 10-5000 characters
- `category`: Valid ItemCategory enum
- `condition`: Valid ItemCondition enum (optional)
- `images`: Array of URLs, 1-10 images required
- `city`: 2-100 characters
- `geoLat`: -90 to 90 (optional)
- `geoLng`: -180 to 180 (optional)
- `isFree`: Boolean (default: true)

#### Update Item
```http
PATCH /api/items/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated description",
  "status": "active"
}
```

**Notes:**
- Only item owner can update
- Cannot update closed or reported items
- All fields are optional

#### Delete Item
```http
DELETE /api/items/:id
Authorization: Bearer <token>
```

**Notes:**
- Only item owner or admin can delete
- Cascade deletes related records (chats, offers, favorites, ratings)

#### Close Item
```http
POST /api/items/:id/close
Authorization: Bearer <token>
```

**Notes:**
- Only item owner can close
- Sets status to "closed" and records closedAt timestamp
- Cannot close already closed items

#### Get My Items
```http
GET /api/items/my?page=1&limit=20&status=active
Authorization: Bearer <token>
```

Returns authenticated user's items.

### Admin-Only Endpoints

#### Feature/Unfeature Item
```http
PATCH /api/items/:id/feature
Authorization: Bearer <token>
Content-Type: application/json

{
  "isFeatured": true
}
```

**Notes:**
- Only admin role can access
- Featured items appear in the featured items list

## Data Models

### Item Status
- `active`: Item is available
- `closed`: Item has been closed by owner
- `reported`: Item has been reported and under review

### Item Condition
- `new`: Brand new, never used
- `like_new`: Barely used, excellent condition
- `good`: Used, good condition
- `fair`: Used, some wear and tear
- `poor`: Used, significant wear

### Item Category
- `electronics`: Phones, laptops, gadgets
- `furniture`: Chairs, tables, beds
- `clothing`: Clothes, shoes, accessories
- `books`: Books, magazines
- `toys`: Children's toys and games
- `sports`: Sports equipment
- `home`: Home appliances and decor
- `garden`: Garden tools and plants
- `automotive`: Car parts and accessories
- `other`: Miscellaneous items

## Business Logic

### View Tracking
- Views are automatically incremented when fetching a single item
- View increment happens asynchronously to avoid blocking the response
- Failed view increments are logged but don't affect the user experience

### Similar Items
- Based on matching category and city
- Excludes the reference item itself
- Only shows active items
- Sorted by most recent first
- Configurable limit (default: 5)

### Search Functionality
- Searches in both title and description fields
- Case-insensitive search
- Uses PostgreSQL's `ILIKE` operator for partial matching

### Geolocation Filtering
- Requires all four bounds (minLat, maxLat, minLng, maxLng)
- Useful for map-based filtering
- Coordinates stored as Decimal(10,8) for latitude, Decimal(11,8) for longitude

## Security & Permissions

- **Create**: Authenticated users only
- **Read**: Public access
- **Update**: Item owner only, cannot update closed/reported items
- **Delete**: Item owner or admin
- **Close**: Item owner only
- **Feature**: Admin only

## Rate Limiting

All endpoints are protected by the global rate limiter:
- 100 requests per 15 minutes per IP (configurable via env)

## Error Handling

Common error responses:

**400 Bad Request** - Validation error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "body.title": "Title must be at least 3 characters"
    }
  }
}
```

**401 Unauthorized** - Authentication required
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Access token is required"
  }
}
```

**403 Forbidden** - Insufficient permissions
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to update this item"
  }
}
```

**404 Not Found** - Item not found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Item not found"
  }
}
```

## Database Indexes

The following indexes are in place for optimal query performance:

- `idx_items_owner`: Fast lookup by owner
- `idx_items_category`: Fast filtering by category
- `idx_items_city`: Fast filtering by city
- `idx_items_status`: Fast filtering by status
- `idx_items_created`: Fast sorting by creation date (descending)

## Testing Examples

### Create an item
```bash
curl -X POST http://localhost:3000/api/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Vintage Wooden Chair",
    "description": "Beautiful handcrafted wooden chair in excellent condition",
    "category": "furniture",
    "condition": "good",
    "images": ["https://example.com/chair1.jpg"],
    "city": "Damascus",
    "isFree": true
  }'
```

### Search for items
```bash
curl "http://localhost:3000/api/items?search=chair&category=furniture&city=Damascus"
```

### Get featured items
```bash
curl "http://localhost:3000/api/items/featured?limit=5"
```

### Update item status
```bash
curl -X PATCH http://localhost:3000/api/items/ITEM_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Title",
    "description": "Updated description"
  }'
```

### Close item
```bash
curl -X POST http://localhost:3000/api/items/ITEM_ID/close \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Delete item
```bash
curl -X DELETE http://localhost:3000/api/items/ITEM_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Integration with Other Modules

The items module integrates with:
- **Users Module**: Item ownership and user profiles
- **Chat Module**: Item-based conversations
- **Offers Module**: Item-based offers
- **Favorites Module**: User favorites on items
- **Ratings Module**: Item-based ratings
- **Upload Module**: Image upload for items

## Future Enhancements

Potential improvements for future iterations:
- Full-text search with PostgreSQL `tsvector`
- Advanced geolocation search with PostGIS
- Item analytics dashboard
- Bulk operations for admins
- Item drafts before publishing
- Scheduled item activation
- Item history/audit log
- Price tracking for non-free items
