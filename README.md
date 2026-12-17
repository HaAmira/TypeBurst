# TypeBurst

Gamified typing practice: balloons fall, you type their words, and they burst. Built as a full-stack TypeScript monorepo with a React frontend and an Express REST API backed by Supabase (PostgreSQL + Auth).

```text
typeburst/
├── frontend/              React 19 + TypeScript + Vite + React Router DOM + Tailwind v4
├── backend/               Node.js + Express + TypeScript REST API
│   └── migrations/        PostgreSQL schema, RLS policies, indexes & signup trigger
└── package.json           Root scripts to install, build, test, and run both apps
```

The frontend never queries the database directly — every read and write goes through the Express API in `backend/`.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, React Router DOM, Tailwind CSS v4, Lucide icons, Vitest
- **Backend**: Node.js 20+, Express, TypeScript, Zod, `@supabase/supabase-js`
- **Database & Auth**: Supabase (PostgreSQL + Row Level Security + Email/Password & optional Google OAuth)

---

## Prerequisites

- **Node.js 20+** and **npm**
- A **Supabase** project (for PostgreSQL and authentication)

---

## Local Setup

### 1. Database Setup (Supabase)

In your Supabase Dashboard → **SQL Editor → New query**, run the migration files in `backend/migrations/` **in filename order**:

1. `backend/migrations/20260828061231_98bf4766-1cf1-44c4-85e6-e7abf4857997.sql` — creates `profiles` and `games` tables, RLS policies, indexes, and the `handle_new_user()` trigger
2. `backend/migrations/20260828061255_05f2c279-2ad0-47c2-b45e-2237f215d65d.sql` — restricts direct execution of `handle_new_user()`
3. `backend/migrations/20260828061641_4be69132-a954-4c95-8c0b-a4edf5f8e93b.sql` — adds the `games_profile_fk` foreign key for leaderboard profile joins

### 2. Environment Variables

Copy the example files and fill in your credentials:

- **Backend** (`backend/.env` from `backend/.env.example`):
  ```env
  PORT=5000
  CLIENT_URL=http://localhost:5173
  SUPABASE_URL=https://your-project-ref.supabase.co
  SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_publishable_key
  ```
- **Frontend** (`frontend/.env` from `frontend/.env.example`):
  ```env
  VITE_API_URL=http://localhost:5000
  ```

> **Google OAuth (optional):** Email/password auth works out of the box. To enable **Sign in with Google**, configure Google as a provider in Supabase (**Authentication → Sign In / Providers → Google**) with your Google Cloud OAuth Client ID/Secret (redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`), and add `http://localhost:5173/auth/callback` (plus your production `/auth/callback` URL) under Supabase **Authentication → URL Configuration → Redirect URLs**.

### 3. Install & Run

From the repository root:

```bash
npm install          # installs concurrently
npm run install:all  # installs backend and frontend dependencies
npm run dev          # starts backend (:5000) + frontend (:5173) together
```

Or run each app separately:

```bash
# Backend (http://localhost:5000)
cd backend && npm install && npm run dev

# Frontend (http://localhost:5173)
cd frontend && npm install && npm run dev
```

---

## Scripts

| Scope | Command | Description |
| --- | --- | --- |
| Root | `npm run install:all` | Install dependencies in both `backend/` and `frontend/` |
| Root | `npm run dev` | Run backend and frontend concurrently |
| Root | `npm run build` | Type-check and build both `backend/` and `frontend/` |
| Root | `npm test` | Run frontend unit tests (Vitest) |
| Backend | `npm run build` / `npm start` | Compile TypeScript to `dist/` and start `node dist/server.js` |
| Frontend | `npm run build` / `npm test` | Build production bundle (`dist/`) and run Vitest suite |

---

## API Reference

All responses follow the envelope `{ success: boolean, data?: unknown, message?: string }`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Health check |
| `POST` | `/api/auth/register` | No | Create an account (`email`, `password`, `username`) |
| `POST` | `/api/auth/login` | No | Sign in and receive session tokens |
| `GET` | `/api/auth/google` | No | Get Google OAuth sign-in URL |
| `POST` | `/api/auth/refresh` | No | Refresh session using `refresh_token` |
| `POST` | `/api/auth/logout` | Yes | Sign out and invalidate cached token |
| `GET` | `/api/auth/me` | Yes | Current authenticated user |
| `GET` | `/api/profile` | Yes | User profile and personal bests |
| `POST` | `/api/games` | Yes | Save a finished game result |
| `GET` | `/api/games` | Yes | User's recent game history (`?limit=25`) |
| `GET` | `/api/statistics` | Yes | Aggregated stats and recent game history |
| `GET` | `/api/games/statistics` | Yes | Alias for `/api/statistics` |
| `GET` | `/api/leaderboard` | No | Top unique-player scores (`?scope=global\|weekly&limit=20`) |

---

## Deployment

- **Database & Auth (Supabase)**: Run all 3 SQL migrations in `backend/migrations/` and set **Site URL** + `/auth/callback` **Redirect URLs** to your production frontend domain.
- **Backend (Render)**:
  - Root Directory: `backend`
  - Build Command: `npm install && npm run build`
  - Start Command: `npm start`
  - Health Check Path: `/api/health`
  - Env Vars: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `CLIENT_URL` (your Vercel URL; supports comma-separated origins)
- **Frontend (Vercel)**:
  - Root Directory: `frontend`
  - Framework Preset: `Vite` (Output Directory: `dist`; SPA routing is configured in `frontend/vercel.json`)
  - Env Var: `VITE_API_URL` (your Render service URL, without a trailing slash)

---

## Gameplay

- **Keyboard-first**: Global keyboard listener (case-insensitive) with a hidden mobile input fallback; typed text floats near the bottom of the arena (`Backspace` edits, `Esc` clears).
- **Modes**: Classic, Time Attack, Endless.
- **Difficulties & Live Speed**: Easy, Medium, Hard; Normal, Fast, and Insane falling-speed presets can be switched live mid-run.
- **Word Dataset**: 340 unique words across beginner, intermediate, advanced, programming, technology, and random categories (`frontend/src/lib/game/words.ts`).
- **60fps Engine**: Scoring, streaks, WPM, accuracy, and level progression run in `frontend/src/lib/game/engine.ts` using a single `requestAnimationFrame` loop that updates DOM transforms directly without per-frame React re-renders.
