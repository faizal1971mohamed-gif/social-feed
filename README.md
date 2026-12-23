# Social Media Feed Application

React (Vite) + Express + MongoDB + WebSockets. JWT login, bcrypt password hashing.

## Features
- User registration and login
- Create posts (max 280 characters) and delete your own posts
- Like and unlike posts
- Comments on posts
- Real time updates with WebSockets: new posts, likes, comments and deletions show up in every open browser without a refresh (the Live badge shows the connection)

## How to run
Needs Node.js 20.6+ and MongoDB running on `localhost:27017`.

1. `npm install`
2. `npm run dev`
3. Open http://localhost:5173 in two browsers (or one normal and one private window), register two users and watch the feed update live

## API summary
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Posts (login needed): `GET/POST /api/posts`, `GET/DELETE /api/posts/:id`, `POST /api/posts/:id/like`, `POST /api/posts/:id/comments`
- WebSocket: `/ws?token=<jwt>` sends `{ type: "new" | "update" | "delete", postId }`
