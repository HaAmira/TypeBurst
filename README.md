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
