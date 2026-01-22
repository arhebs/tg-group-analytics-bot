# TG Group Analytics Bot

Telegram group analytics bot + small web UI.

Stack: Node.js + TypeScript, Telegraf (bot), Next.js App Router (web), Postgres (raw SQL via `pg`), Redis (cache + rate
limit), Gemini API (`@google/genai`), Docker Compose, Vitest.

## What It Does

- Ingest group messages (privacy mode must be disabled).
- Bot commands:
    - `/stats`: top talkers + totals with time range buttons.
    - `/analyze`: Gemini-backed personality/behavior summary (reply to a user or pass `@username`).
    - `/forgetme`: delete your stored messages in the current chat.
- Web:
    - `POST /api/analyze`: public endpoint with Redis rate limiting; analyzes `@username` scoped to the most recent chat
      where
      that username was seen.
    - Minimal UI at `/`.

## Data Stored

Postgres tables (see `packages/shared/migrations/001_init.sql`):

- `chats`: chat id + title
- `users`: user id + username/name
- `messages`: chat id + message id + user id + message text + timestamp
- `chat_users`: first/last seen + message_count per (chat,user)

Deletion:

- `/forgetme` deletes your rows in `messages` and `chat_users` for that chat.

## AI / Privacy Notes

- The bot stores message text to compute stats and build Gemini prompts.
- The analysis prompt uses the last N messages; each message line is truncated to avoid runaway prompt size.
- Do not log raw message text in production logs.

## Setup

1) Create a Telegram bot via `@BotFather` and disable privacy mode (`/setprivacy` -> `Disable`).

2) Create `.env` in repo root (do not commit). Start from `.env.example`.

Required:

- `BOT_TOKEN`
- `GEMINI_API_KEY`

## Run With Docker Compose

Prereqs:

- Docker Engine + `docker compose`
- `docker buildx` (on Arch/EndeavourOS: `sudo pacman -S docker-buildx`)

Run:

```bash
docker compose up --build
```

Web UI: http://localhost:3000

## Local Dev

```bash
npm install

# shared
npm -w packages/shared run typecheck
npm test

# bot
npm -w apps/bot run dev

# web
npm -w apps/web run dev
```

## Repo Layout

```
./
├── apps/
│   ├── bot/              # Telegraf bot app
│   └── web/              # Next.js app
└── packages/
    └── shared/           # db/models/redis/services
```
