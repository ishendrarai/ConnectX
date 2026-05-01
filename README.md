# ConnectX — Full-Stack Social Platform

> React 18 + Vite · Node.js + Express · MongoDB · Redis · Socket.io · JWT Auth

![Node](https://img.shields.io/badge/Node.js-20-green)
![React](https://img.shields.io/badge/React-18-blue)
![MongoDB](https://img.shields.io/badge/MongoDB-7-brightgreen)
![License](https://img.shields.io/badge/License-MIT-yellow)
![CI](https://img.shields.io/github/actions/workflow/status/ishendrarai/ConnectX/ci.yml?branch=main&label=CI)

---

## Overview

ConnectX is a full-stack social platform where users can follow each other, post content, get real-time notifications, and discover trending topics. Built as a production-grade reference for Node.js + React applications with dual-token JWT auth, Socket.io real-time events, and a Redis-backed caching layer.

> 📸 **Screenshots:** Add screenshots to a `screenshots/` folder in the repo to preview the feed and notification UI here.

---

## Table of Contents

- [Overview](#overview)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [WebSocket Events](#websocket-events)
- [Security Features](#security-features)
- [Environment Variables](#environment-variables)
- [Docker Compose](#docker-compose-optional)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Project Structure

```
connectx/
├── backend/                  # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth/         # Register, Login, Refresh, Logout, Me
│   │   │   ├── posts/        # Feed, Create, Like, Bookmark, Delete
│   │   │   ├── users/        # Profile, Follow, Suggestions
│   │   │   ├── notifications/# Real-time notifications
│   │   │   └── discover/     # Trending topics, Search
│   │   ├── config/           # DB, Redis, Env validation
│   │   ├── lib/              # Logger, JWT utils, Socket.io, Seed
│   │   ├── middleware/        # Auth, Error handler, Validation, Rate limit
│   │   ├── app.ts            # Express app
│   │   └── server.ts         # HTTP server + graceful shutdown
│   ├── .env                  # Dev environment variables
│   └── package.json
│
├── frontend/                 # React 18 + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── api/              # Axios client + service layer + Socket.io client
│   │   ├── features/         # auth, feed, posts, profile, notifications
│   │   ├── store/            # Zustand stores (auth, ui)
│   │   ├── components/       # Shared UI components
│   │   └── types/            # TypeScript interfaces
│   ├── .env                  # Vite env vars
│   └── package.json
│
└── package.json              # Root monorepo scripts
```

---

## Quick Start

### Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 20 LTS | Required |
| MongoDB | 7.x | Local or Atlas |
| Redis | 7.x | Optional — server degrades gracefully |

---

### 1. Install dependencies

```bash
# From project root
npm run install:all

# OR install individually:
cd backend && npm install
cd ../frontend && npm install
```

---

### 2. Configure environment

Backend `.env` is pre-configured for local development. Minimum required values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/connectx
JWT_ACCESS_SECRET=<run: openssl rand -hex 32>
JWT_REFRESH_SECRET=<run: openssl rand -hex 32>
# Optional — Redis is gracefully skipped if absent:
# REDIS_URL=redis://localhost:6379
```

Frontend `.env` points to `http://localhost:5000` by default — no changes needed for local dev.

---

### 3. Start MongoDB and Redis

```bash
# MongoDB (macOS with Homebrew)
brew services start mongodb-community

# Redis
brew services start redis

# Or with Docker:
docker run -d -p 27017:27017 mongo:7
docker run -d -p 6379:6379 redis:7-alpine
```

---

### 4. Seed the database (optional but recommended)

```bash
cd backend
npm run seed
```

This creates **4 users** and **5 sample posts**.

**Login credentials (all share same password):**

| Email | Password |
|-------|----------|
| alex@connectx.io | Password123! |
| sarah@connectx.io | Password123! |
| jordan@connectx.io | Password123! |
| elena@connectx.io | Password123! |

---

### 5. Run development servers

```bash
# From project root — starts both concurrently
npm run dev

# OR start individually:
cd backend  && npm run dev    # → http://localhost:5000
cd frontend && npm run dev    # → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## API Reference

Base URL: `http://localhost:5000/api/v1`

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Create account |
| POST | `/auth/login` | — | Login, returns access token + sets refresh cookie |
| POST | `/auth/refresh` | Cookie | Rotate refresh token, get new access token |
| POST | `/auth/logout` | Bearer | Revoke tokens, clear cookie |
| GET | `/auth/me` | Bearer | Get current user |
| PUT | `/auth/me` | Bearer | Update profile |

### Posts & Feed

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/posts?type=for-you&cursor=&limit=` | Bearer | Cursor-paginated feed |
| POST | `/posts` | Bearer | Create post |
| DELETE | `/posts/:id` | Bearer | Delete own post |
| POST | `/posts/:id/like` | Bearer | Like post |
| DELETE | `/posts/:id/like` | Bearer | Unlike post |
| POST | `/posts/:id/bookmark` | Bearer | Bookmark post |
| DELETE | `/posts/:id/bookmark` | Bearer | Remove bookmark |
| GET | `/posts/bookmarks` | Bearer | My bookmarks |
| GET | `/posts/user/:userId` | — | User's posts |

<details>
<summary>📋 Example: POST /auth/register</summary>

**Request body:**
```json
{
  "username": "alex",
  "email": "alex@connectx.io",
  "password": "Password123!"
}
```

**Response (201):**
```json
{
  "user": { "id": "...", "username": "alex", "email": "alex@connectx.io" },
  "accessToken": "<jwt>"
}
```
</details>

<details>
<summary>📋 Example: POST /posts (create post)</summary>

**Request body:**
```json
{ "content": "Hello ConnectX!", "hashtags": ["hello"] }
```

**Response (201):**
```json
{
  "id": "...", "content": "Hello ConnectX!", "author": { "id": "...", "username": "alex" },
  "likes": 0, "bookmarks": 0, "createdAt": "2024-01-01T00:00:00Z"
}
```
</details>

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users/suggestions` | "Who to follow" list |
| GET | `/users/:id` | Get user by ID or username |
| POST | `/users/:id/follow` | Follow user |
| DELETE | `/users/:id/follow` | Unfollow user |

### Notifications

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications` | Get all (add `?unread=true` for unread only) |
| PUT | `/notifications/read-all` | Mark all as read |
| PUT | `/notifications/:id/read` | Mark one as read |

### Discover

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/trending` | Trending hashtags |
| GET | `/search?q=term` | Search posts + users |

---

## WebSocket Events

Connect to: `ws://localhost:5000/feed` and `ws://localhost:5000/notifications`

Pass `auth: { token: '<accessToken>' }` in Socket.io handshake options.

| Namespace | Event | Payload |
|-----------|-------|---------|
| `/feed` | `new_post` | Full post object |
| `/notifications` | `notification` | Notification object |

---

## Security Features

- **Dual-token JWT** — 15-min access token (in-memory) + 7-day refresh token (HTTP-only cookie)
- **Token blacklisting** — Revoked tokens stored in Redis with TTL
- **Refresh token rotation** — Each refresh issues a new token and blacklists the old one
- **Concurrent refresh queue** — Multiple simultaneous 401s trigger only one refresh call
- **bcrypt-12** password hashing
- **Helmet** security headers
- **CORS** restricted to `CLIENT_ORIGIN`
- **Rate limiting** — Auth routes: 20 req/15min; API: 120 req/min

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | — | development | Runtime environment |
| `PORT` | — | 5000 | HTTP server port |
| `MONGO_URI` | ✅ | — | MongoDB connection string |
| `REDIS_URL` | — | — | Redis URL (optional) |
| `JWT_ACCESS_SECRET` | ✅ | — | Min 32 chars |
| `JWT_REFRESH_SECRET` | ✅ | — | Min 32 chars |
| `JWT_ACCESS_EXPIRES_IN` | — | 15m | Access token TTL |
| `JWT_REFRESH_EXPIRES_IN` | — | 7d | Refresh token TTL |
| `CLIENT_ORIGIN` | — | http://localhost:5173 | CORS allowed origin |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend base URL |
| `VITE_SOCKET_URL` | Socket.io server URL |
| `VITE_APP_NAME` | App display name |

---

## Docker Compose (optional)

```yaml
# docker-compose.yml (add to project root)
services:
  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  backend:
    build: ./backend
    ports: ["5000:5000"]
    environment:
      MONGO_URI: mongodb://mongo:27017/connectx
      REDIS_URL: redis://redis:6379
      JWT_ACCESS_SECRET: change_me_in_production
      JWT_REFRESH_SECRET: change_me_in_production
      CLIENT_ORIGIN: http://localhost:5173
    depends_on: [mongo, redis]

  frontend:
    build: ./frontend
    ports: ["5173:80"]
    depends_on: [backend]

volumes:
  mongo_data:
```

---

## Troubleshooting

**`MongooseServerSelectionError`** — MongoDB is not running. Start it with `brew services start mongodb-community` or `mongod`.

**`Redis connection error`** — Redis is optional. The server starts fine without it; caching and token blacklisting will be skipped.

**`CORS error` in browser** — Ensure `CLIENT_ORIGIN` in `backend/.env` exactly matches your frontend URL including port (no trailing slash).

**Feed is empty after seeding** — Log in with one of the seed accounts, not a newly registered account. Or register a new account and create posts.

**Socket.io not connecting** — Verify `VITE_SOCKET_URL` matches the backend URL. Check browser DevTools → Network → WS tab for the connection attempt.

**JWT secret validation error** — Secrets must be at least 32 characters. Run `openssl rand -hex 32` to generate a valid one.

---

## Contributing

Contributions are welcome! Here's the workflow:

1. **Fork** the repository on GitHub, then clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/ConnectX.git
   cd ConnectX
   git remote add upstream https://github.com/ishendrarai/ConnectX.git
   ```
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes, then run the dev servers to verify
4. Commit with a descriptive message: `git commit -m "feat: describe change"`
5. Push and open a Pull Request against `main`

**Commit types:** `feat` · `fix` · `docs` · `refactor` · `test` · `chore`

To report bugs or suggest features, [open an issue](https://github.com/ishendrarai/ConnectX/issues) before writing code.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
