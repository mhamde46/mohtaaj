# Internationalization (i18n) Guide

This project supports both English and Arabic languages with automatic translation.

## How It Works

1. **Message Keys**: All messages use English text as keys
2. **Automatic Translation**: The system automatically translates to the user's preferred language
3. **Response Format**: API responses include both `message` (translated) and `messageKey` (original English)

## Usage in Controllers

### Success Responses

```typescript
import { sendSuccess } from '../../common/utils/response.util';

// Simple success response
sendSuccess(res, data, 201);

// Success with message
sendSuccess(res, data, 'Item created successfully', 201);

// Success with interpolation parameters
sendSuccess(res, data, 'You have a new message from {{senderName}}', 200, undefined, {
  senderName: 'John Doe'
});
```

### Error Responses

```typescript
import { sendError } from '../../common/utils/response.util';

// Simple error
sendError(res, 'NOT_FOUND', 'Item not found', 404);

// Error with interpolation
sendError(res, 'VALIDATION_ERROR', 'Your account has been suspended. Reason: {{reason}}', 403, undefined, req, {
  reason: 'Violating terms of service'
});
```

## Language Detection

The system detects language in this order:

1. **Query Parameter**: `?lang=ar` or `?lang=en`
2. **Accept-Language Header**: Sent by the browser/client
3. **Default**: Falls back to English

### Examples

```bash
# Request in Arabic using query parameter
GET /api/items?lang=ar

# Request in Arabic using header
GET /api/items
Accept-Language: ar

# Request in English (default)
GET /api/items
```

## Response Format

### English Response
```json
{
  "success": true,
  "message": "Item created successfully",
  "messageKey": "Item created successfully",
  "data": { ... },
  "timestamp": "2025-01-19T10:00:00.000Z"
}
```

### Arabic Response
```json
{
  "success": true,
  "message": "تم إنشاء العنصر بنجاح",
  "messageKey": "Item created successfully",
  "data": { ... },
  "timestamp": "2025-01-19T10:00:00.000Z"
}
```

## Adding New Translations

### 1. Add to English file (`src/common/i18n/locales/en.json`):
```json
{
  "Your new message here": "Your new message here"
}
```

### 2. Add Arabic translation (`src/common/i18n/locales/ar.json`):
```json
{
  "Your new message here": "رسالتك الجديدة هنا"
}
```

### 3. Use in code:
```typescript
sendSuccess(res, data, 'Your new message here', 200);
```

## Message Interpolation

For dynamic content, use `{{paramName}}` syntax:

### Translation Files:
```json
{
  "Welcome {{name}}, you have {{count}} messages": "Welcome {{name}}, you have {{count}} messages"
}
```

### Arabic:
```json
{
  "Welcome {{name}}, you have {{count}} messages": "مرحبا {{name}}، لديك {{count}} رسائل"
}
```

### Usage:
```typescript
sendSuccess(res, data, 'Welcome {{name}}, you have {{count}} messages', 200, undefined, {
  name: 'Ahmed',
  count: 5
});
```

## Available Message Keys

Check the following files for all available translations:
- `src/common/i18n/locales/en.json` - English translations
- `src/common/i18n/locales/ar.json` - Arabic translations

## Enabling Language Middleware

Add to your Express app:

```typescript
import { languageMiddleware } from './common/middleware/language.middleware';

app.use(languageMiddleware);
```

## Client Integration

### JavaScript/TypeScript
```typescript
// Fetch with Arabic language
fetch('/api/items?lang=ar')

// Or using headers
fetch('/api/items', {
  headers: {
    'Accept-Language': 'ar'
  }
})
```

### React Example
```typescript
const [locale, setLocale] = useState('en');

const fetchItems = async () => {
  const response = await fetch(`/api/items?lang=${locale}`);
  const data = await response.json();

  // Use data.message for display (already translated)
  console.log(data.message);

  // Use data.messageKey if you want to handle translation client-side
  console.log(data.messageKey);
};
```
