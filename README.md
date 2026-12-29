# Kyro

**An AI-powered blogging and real-time communication platform.**

Kyro is a full-stack web application that combines content publishing, social interaction, real-time messaging, video calling and AI-powered assistance in one platform.

Users can create and manage blogs, discover content, connect with other users, exchange messages, make audio/video calls and interact with an AI assistant.

---

## Features

### Authentication & Security
- User registration and login.
- JWT-based authentication.
- Access and refresh token management.
- Redis-backed session management.
- Email verification.
- Forgot password and password reset.
- Role-based access control.
- Protected and verified-user routes.
- Request validation and rate limiting.
- CSRF and origin protection.

### Blogging Platform
- Create, edit and delete blog posts.
- Save blogs as drafts.
- Publish and unpublish articles.
- Public and private blog visibility.
- Blog categories and tags.
- Blog search and pagination.
- Related blog recommendations.
- Blog view tracking.
- Blog thumbnail uploads.
- User blog dashboard and statistics.

### User Profiles
- Public user profiles.
- Profile editing.
- Profile avatar and cover image uploads.
- User information management.
- User search.

### Real-Time Messaging
- Private conversations.
- Real-time message delivery.
- Message persistence.
- Message read status.
- Online and offline presence.
- Last-seen information.
- Optimistic message updates.
- Message delivery error handling.

### Audio & Video Calling
- One-to-one audio calls.
- One-to-one video calls.
- WebRTC peer connections.
- Socket.IO-based signaling.
- Incoming call notifications.
- Accept and reject calls.
- Busy and timeout handling.
- Microphone and camera controls.
- Call disconnection handling.

### Kyro AI
An AI-powered assistant integrated with Google's Gemini API.

Capabilities:
- General-purpose AI conversations.
- Technical explanations.
- Blog writing assistance.
- Blog topic suggestions.
- Creative title suggestions.
- Markdown-formatted responses.
- Conversation context.
- Message loading and error states.
- Word-by-word response animations.

AI requests are processed through the backend to keep provider credentials out of the frontend.

---

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Shadcn UI
- Redux Toolkit
- TanStack Query
- React Router
- Axios
- Socket.IO Client
- Lucide React

### Backend
- Node.js
- TypeScript
- Hono
- Prisma ORM
- PostgreSQL
- Redis
- Socket.IO
- Zod
- JWT

### Real-Time Communication
- Socket.IO
- WebRTC
- STUN/TURN

### External Services
- Google Gemini API — AI assistance
- Cloudinary — Image storage
- Resend — Transactional emails
- Neon — Managed PostgreSQL database

### Development Tools
- Git
- GitHub
- Postman
- VS Code

---

## System Architecture

Kyro follows a modular architecture that separates the frontend, REST API, real-time communication server and data layer.

```text
                 CLIENT
                   |
                   |
          React + TypeScript
                   |
          -------------------
          |                 |
       REST API          Socket.IO
          |                 |
          |                 |
      Hono Backend     Socket Server
          |                 |
          |                 |
      Prisma ORM       Redis / PostgreSQL
          |
    ----------------
    |       |      |
 PostgreSQL Redis External APIs
                   |
          ------------------
          |        |       |
       Gemini  Cloudinary Resend
```

### Application Structure

```text
Kyro/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── config/
│       ├── hooks/
│       ├── pages/
│       ├── provider/
│       ├── routes/
│       ├── services/
│       ├── store/
│       ├── types/
│       └── utils/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── blog/
│   │   │   ├── ai/
│   │   │   ├── user/
│   │   │   └── ...
│   │   ├── routes/
│   │   └── utils/
│   └── prisma/
│
└── socket-server/
    └── src/
```

*The structure above illustrates the main application organization. Individual filenames and additional modules may vary.*

---

## Getting Started

### Prerequisites

Install the following before running Kyro:

- Node.js
- npm
- PostgreSQL
- Redis
- Git

You will also need API credentials for the external services you want to use.

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Kyro
```

### 2. Install Dependencies

Install dependencies separately in each application directory:

```bash
cd frontend
npm install

cd ../backend
npm install

cd ../socket-server
npm install
```

### 3. Configure Environment Variables

Create environment files in the appropriate application directories.

The following is a configuration reference. Match the variable names to the actual environment schemas in each application.

**Backend (.env)**

```env
NODE_ENV=development
PORT=5000

DATABASE_URL=your_postgresql_connection_string

REDIS_URL=your_redis_connection_string

GEMINI_API_KEY=your_gemini_api_key

CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

RESEND_API_KEY=your_resend_api_key

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret

FRONTEND_URL=http://localhost:5173
```

**Frontend (.env)**

```env
VITE_API_URL=http://localhost:5000/api
```

**Socket Server (.env)**

```env
PORT=4000
```

Add any additional variables required by your actual application configuration.

Never commit real API keys, database credentials or JWT secrets to GitHub.

### 4. Database Setup

Configure your PostgreSQL connection and apply Prisma migrations.

```bash
cd backend

npx prisma generate
npx prisma migrate deploy
```

For local development with migrations that have not yet been deployed, use the appropriate Prisma development migration command.

### 5. Run the Applications

Open separate terminal sessions.

**Frontend**

```bash
cd frontend
npm run dev
```

**Backend**

```bash
cd backend
npm run dev
```

**Socket Server**

```bash
cd socket-server
npm run dev
```

The exact scripts depend on the package.json configuration in each application.

---

## Security

Kyro incorporates several security mechanisms:

- JWT-based authentication.
- Refresh-token session management.
- Redis-backed rate limiting.
- Role-based authorization.
- Email verification enforcement.
- Zod request validation.
- CSRF protection.
- Origin validation.
- Protected API endpoints.
- Blog ownership authorization.
- Secure handling of external API credentials.

---

## AI Integration

Kyro integrates Google's Gemini API through its Hono backend.

The request flow:

```text
React Frontend
      |
      | User Prompt
      |
      v
Hono AI Endpoint
      |
      | Authentication
      | Request Validation
      | Rate Limiting
      |
      v
Gemini AI Service
      |
      | Generated Response
      |
      v
Hono Backend
      |
      v
React Frontend
```

The Gemini API key remains on the backend and is never exposed to the browser.

---

## Future Improvements

- AI-powered blog title generation.
- AI-powered blog content improvement.
- Persistent AI conversation history.
- Streaming AI responses.
- Improved WebRTC connectivity with TURN infrastructure.
- Automated unit and integration testing.
- Performance optimization and load testing.
- Production deployment and monitoring.

---

## Contributing

Contributions, suggestions and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes.
5. Submit a pull request.

---

## License

This project is currently available for learning and development purposes.

Choose and add an appropriate open-source license before permitting reuse or redistribution.

---

**Built with React, TypeScript, Hono, PostgreSQL, Redis, Socket.IO, WebRTC and Gemini AI.**