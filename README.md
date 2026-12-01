# VoxBiz prototype

A working, voice-first business management prototype for small businesses.

## Run with Docker (one command)

```bash
docker compose up --build
```

Open http://localhost:3000

## Run without Docker

```bash
npm install
npm run dev
```

Open http://localhost:3000

## What works in this prototype

- Dashboard with sales, orders, low-stock and profit snapshot
- Add, search and adjust inventory
- Create and update customer orders
- Record income and expenses
- Voice command capture using the browser Web Speech API where supported
- Text command fallback, so the app remains usable without microphone support
- Local browser persistence using localStorage
- Responsive layout for desktop and mobile

## Voice examples

- "Add 5 candles to stock"
- "Create an order for 3 lavender candles"
- "Show low stock"
- "Record expense 250 for packaging"
- "Show sales"

Voice recognition availability and language support depend on the browser and device. No AI provider key is required to start the app. The prototype uses a transparent local command parser, not a cloud AI model.

## Prototype limitations

This is a demonstration build, not production accounting software. Data is stored in the current browser only. It does not yet sync across devices, connect to tax systems, send invoices, or provide legally reliable tax advice. Before production use, add authenticated backend storage, backups, audit logs, permissions, and a tested multilingual speech/AI provider.

## GitHub submission

Create a **public** repository, upload all project files (including `docker-compose.yml`, `.env.example`, `Dockerfile`, and this README), then verify the repository from a fresh clone:

```bash
git clone YOUR_PUBLIC_REPOSITORY_URL
cd voxbiz-prototype
docker compose up --build
```

The app should appear at port 3000.
