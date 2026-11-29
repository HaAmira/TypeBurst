# TypeBurst

Gamified typing practice: balloons fall, you type their word, they burst. This
repository is a conventional full-stack app you can open in VS Code and run
locally.

```
typeburst/
├── frontend/   React 19 + TypeScript + Vite + React Router DOM + Tailwind v4
└── backend/    Node.js + Express + TypeScript REST API
```

The frontend never talks to the database directly — every read and write goes
through the Express API in `backend/`.

## Prerequisites

- Node.js 20+
- npm (or pnpm/yarn)
- A Postgres/auth backend (Supabase project) — the SQL schema lives in
  `backend/migrations/`

## 1. Backend

```bash
cd backend
cp .env.example .env      # fill in SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev               # http://localhost:5000
```

Apply the SQL files in `backend/migrations/` (in filename order) to your
database before first use. They create the `profiles` and `games` tables,
row-level-security policies, indexes and the signup trigger.

## 2. Frontend

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm install
npm run dev               # http://localhost:5173
```

## Run both at once

From the repository root:

```bash
npm install       # installs concurrently
npm run install:all
npm run dev       # backend + frontend together
```

## API

| Method | Endpoint              | Auth | Description                     |
| ------ | --------------------- | ---- | ------------------------------- |
| GET    | `/api/health`         | no   | Health check                    |
| POST   | `/api/auth/register`  | no   | Create an account               |
| POST   | `/api/auth/login`     | no   | Sign in, returns a token        |
| POST   | `/api/auth/logout`    | yes  | Sign out                        |
| GET    | `/api/auth/me`        | yes  | Current user                    |
| GET    | `/api/profile`        | yes  | Profile + personal bests        |
| POST   | `/api/games`          | yes  | Save a finished game            |
| GET    | `/api/games`          | yes  | Game history                    |
| GET    | `/api/statistics`     | yes  | Aggregated statistics           |
| GET    | `/api/leaderboard`    | no   | Top scores (`?scope=global\|weekly`) |

Every response uses the same envelope: `{ success, data?, message? }`.

## Gameplay

- Global keyboard listener — there is no visible input field.
- Typed text floats near the bottom of the arena.
- Speed presets: Normal, Fast, Insane (applies to every balloon, live).
- Modes: Classic, Time Attack, Endless. Difficulties: Easy, Medium, Hard.
- Scoring, streaks, WPM, accuracy and level progression run in
  `frontend/src/lib/game/engine.ts`, a framework-agnostic class driven by a
  single `requestAnimationFrame` loop that writes transforms straight to the
  DOM (no React re-render per frame).
