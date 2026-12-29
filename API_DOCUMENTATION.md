# Kyro API Documentation

## 1. Base URL

```text
http://localhost:5000/api
```

All endpoints below are relative to this base URL.

Authentication uses HTTP cookies. For browser-based requests, include credentials.

---

## 2. Authentication API

Base path: `/auth`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/register` | Register a new account | Public |
| POST | `/auth/login` | Login | Public |
| POST | `/auth/refresh-token` | Refresh access token | Refresh cookie |
| POST | `/auth/logout` | Logout | Session-dependent |
| GET | `/auth/me` | Get current user | Authenticated |
| POST | `/auth/send-verifiction-code` | Send verification code | Authenticated |
| POST | `/auth/verify-email` | Verify email | Authenticated |
| POST | `/auth/forgot-password` | Request password reset | Public |
| POST | `/auth/reset-password` | Reset password | Reset-code dependent |

### Register

`POST /auth/register`

Request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "username": "johndoe",
  "password": "Password@123"
}
```

Validation:
- Name: 2–50 characters.
- Email: valid email address.
- Username: 3–30 characters; letters, numbers and underscores only.
- Password: 8–64 characters, including uppercase, lowercase, number and special character.

### Login

`POST /auth/login`

```json
{
  "email": "john@example.com",
  "password": "Password@123"
}
```

### Verify Email

`POST /auth/verify-email`

```json
{
  "code": "123456"
}
```

### Forgot Password

`POST /auth/forgot-password`

```json
{
  "email": "john@example.com"
}
```

### Reset Password

`POST /auth/reset-password`

```json
{
  "email": "john@example.com",
  "code": "123456",
  "password": "NewPassword@123",
  "confirmPassword": "NewPassword@123"
}
```

---

## 3. Profile API

Base path: `/profile`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/profile/me` | Get own profile | Authenticated |
| GET | `/profile/:username` | Get public profile | Public |
| PATCH | `/profile/me` | Update profile | Authenticated |
| POST | `/profile/avatar` | Upload avatar | Authenticated |
| POST | `/profile/cover` | Upload cover image | Authenticated |
| DELETE | `/profile/avatar` | Delete avatar | Authenticated |
| DELETE | `/profile/cover` | Delete cover image | Authenticated |

Image uploads use `multipart/form-data`.

Maximum request body size: 6 MB.

---

## 4. User API

Base path: `/user`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/user/search` | Search users | Authenticated |

---

## 5. Blog API

Base path: `/blog`

### Blog Retrieval

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/blog` | Get blogs | Public |
| GET | `/blog/me` | Get own blogs | Authenticated |
| GET | `/blog/me/stats` | Get blog statistics | Authenticated |
| GET | `/blog/me/:id` | Get own blog by ID | Authenticated |
| GET | `/blog/trending` | Get trending blogs | Public |
| GET | `/blog/:slug/related` | Get related blogs | Public |
| GET | `/blog/:slug` | Get blog by slug | Public |

### Blog Management

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/blog` | Create blog | Verified user |
| PATCH | `/blog/:id` | Update blog | Owner + verified |
| PATCH | `/blog/:id/publish` | Publish blog | Owner + verified |
| PATCH | `/blog/:id/unpublish` | Unpublish blog | Owner + verified |
| DELETE | `/blog/:id` | Delete blog | Owner + verified |

### Blog Thumbnail

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/blog/:id/thumbnail` | Upload thumbnail | Owner + verified |
| DELETE | `/blog/:id/thumbnail` | Delete thumbnail | Owner + verified |

Thumbnail uploads use `multipart/form-data`.

Maximum request body size: 6 MB.

### Blog Views

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/blog/:slug/view` | Track blog view | Public |

---

## 6. Category API

Base path: `/category`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/category` | Get categories | Public |
| POST | `/category` | Create category | Admin + verified |
| PATCH | `/category/:id` | Update category | Admin + verified |
| DELETE | `/category/:id` | Delete category | Admin + verified |

---

## 7. Tag API

Base path: `/tag`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/tag` | Get tags | Public |
| POST | `/tag` | Create tag | Verified user |
| DELETE | `/tag/:id` | Delete tag | Admin + verified |

---

## 8. Conversation API

Base path: `/conversation`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/conversation` | Get conversations | Authenticated |
| GET | `/conversation/:conversationId` | Get conversation details | Authenticated |
| GET | `/conversation/:conversationId/messages` | Get messages | Authenticated |
| POST | `/conversation` | Create conversation | Authenticated |

### Create Conversation

`POST /conversation`

Request:

```json
{
  "userId": 10
}
```

Validation:
- `userId` must be a positive integer.
- Unknown request properties are rejected.

### Internal Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/conversation/internal/verify-membership` | Verify conversation membership |
| POST | `/conversation/internal/message` | Create message internally |
| POST | `/conversation/internal/message-status` | Update message status internally |

These endpoints are intended for internal service communication and must not be treated as public APIs.

---

## 9. Kyro AI API

Base path: `/ai`

### Chat with AI

`POST /ai/chat`

Access:
- Authenticated users.
- Email verification required.

Request:

```json
{
  "messages": [
    {
      "role": "user",
      "content": "Explain REST APIs in simple terms."
    }
  ]
}
```

Supported roles:
- `user`
- `model`

Validation:
- Minimum 1 message.
- Maximum 20 messages.
- Maximum 4,000 characters per message.
- Last message must have the `user` role.
- Unknown properties are rejected.

Success response:

```json
{
  "success": true,
  "message": "AI response generated successfully",
  "data": {
    "message": "A REST API allows different applications to communicate..."
  }
}
```

Rate limit: 10 requests per authenticated user per hour.

---

## 10. Rate Limiting

Kyro uses Redis-backed rate limiting.

| Endpoint | Maximum Requests | Time Window |
|---|---:|---:|
| Register | 5 | 15 minutes |
| Login (IP) | 10 | 15 minutes |
| Login (account) | 15 | 15 minutes |
| Refresh token | 30 | 1 minute |
| Get current user | 60 | 1 minute |
| Profile updates | 10 | 1 minute |
| User search | 30 | 1 minute |
| Create blog | 10 | 1 minute |
| Update blog | 20 | 1 minute |
| Create conversation | 20 | 1 minute |
| AI chat | 10 | 1 hour |

Other endpoints also have individual limits configured in their route definitions.

---

## 11. Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 413 | Payload Too Large |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
| 502 | Bad Gateway |

---

## 12. External Integrations

| Technology | Purpose |
|---|---|
| PostgreSQL | Database |
| Prisma ORM | Database access |
| Redis | Sessions, caching and rate limiting |
| Google Gemini | AI assistant |
| Cloudinary | Image storage |
| Resend | Email delivery |
| Socket.IO | Real-time communication |
| WebRTC | Audio and video calls |

---

## 13. Security

- JWT authentication.
- Refresh-token session management.
- Redis-backed rate limiting.
- Email verification middleware.
- Role-based authorization.
- Blog ownership verification.
- Zod request validation.
- CSRF protection.
- Origin validation.
- Backend-only AI credentials.

---

**Kyro — API Documentation**

Full-stack blogging, AI assistance and real-time communication platform.