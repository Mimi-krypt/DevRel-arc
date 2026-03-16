# X Community Contract Scanner

Scans X (Twitter) daily for new communities that have Solana contract addresses in their bio or description. Sends notifications to Telegram when new communities are found.

## Features

- **X API v2** search for communities mentioning crypto/token keywords
- **Scraping fallback** via Nitter when the API is unavailable or rate-limited
- **Solana address detection** using base58 pattern matching
- **Telegram notifications** with community details and contract addresses
- **Deduplication** — tracks seen communities to avoid duplicate alerts
- **Cron scheduling** — runs daily (configurable) or as a one-shot scan

## Setup

1. Clone the repo and install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

You'll need:
- **X API Bearer Token** — get from [X Developer Portal](https://developer.x.com/en/portal/dashboard) (Basic tier or higher for search)
- **Telegram Bot Token** — create via [@BotFather](https://t.me/BotFather)
- **Telegram Chat ID** — get via [@userinfobot](https://t.me/userinfobot)

3. Build and run:

```bash
npm run build
npm start
```

Or run in dev mode:

```bash
npm run dev
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `X_BEARER_TOKEN` | — | X API v2 bearer token |
| `TELEGRAM_BOT_TOKEN` | — | Telegram bot token |
| `TELEGRAM_CHAT_ID` | — | Telegram chat/channel ID |
| `CRON_SCHEDULE` | `0 9 * * *` | Cron expression for scan schedule |
| `SEARCH_KEYWORDS` | `crypto,solana,token,memecoin,defi` | Comma-separated search terms |
| `RUN_MODE` | `cron` | `cron` for scheduled, `once` for single run |
| `SEEN_DATA_FILE` | `./data/seen.json` | Path to deduplication store |

## How It Works

1. Searches X for tweets/posts that reference communities and contain crypto-related keywords
2. Extracts community IDs from `x.com/i/communities/` URLs found in results
3. Enriches community data by fetching details (API or scraping)
4. Scans community names and descriptions for Solana addresses (base58, 32-44 chars)
5. Sends Telegram notifications for any new communities with contract addresses
6. Tracks seen communities to avoid duplicate notifications

## Architecture

```
src/
├── index.ts       # Entry point — cron scheduler or one-shot runner
├── config.ts      # Environment config
├── types.ts       # TypeScript interfaces
├── scanner.ts     # Main scan orchestrator
├── xapi.ts        # X API v2 search
├── scraper.ts     # Nitter/scraping fallback
├── solana.ts      # Solana address detection
├── telegram.ts    # Telegram notifications
├── store.ts       # Persistence for seen communities
└── logger.ts      # Winston logger
```
