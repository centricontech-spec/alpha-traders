# Live Data Crons & Local Testing Guide

In production the running site refreshes these caches itself (`lib/server/boot.ts`), so no cron job is needed.
Set `LIVE_JOBS=0` to turn that off and use cron instead.

This app serves live **Economic Calendar**, **US Fed Rate & FOMC Dates**, **FedWatch Odds**, **Myfxbook Retail Sentiment**, and **Gemini Chart Analyzer** with $0/month extra infrastructure using local JSON caches under `data/cache/`.

## 1. Local Testing

### Step A — Populate the cache once
```bash
npm run cron:all
```
This runs:
- `calendar` → `data/cache/calendar.json` (Forex Factory / FairEconomy JSON)
- `fed` → `data/cache/fed.json` (NY Fed EFFR API + Federal Reserve Monetary RSS + FOMC Calendar HTML)
- `fedwatch` → `data/cache/fedwatch.json` (Polymarket FOMC markets, with CME 30-day Fed Funds Futures `ZQ*.CBT` automatic fallback)
- `sentiment` → `data/cache/sentiment.json` (Myfxbook Community Outlook — reuses session token to stay well under 100 req/24h)

Run any single job individually:
```bash
npm run cron:calendar
npm run cron:fed
npm run cron:fedwatch
npm run cron:sentiment
```

### Step B — Start Next.js locally
```bash
npm run dev
```
Then open:
- `http://localhost:3000/dashboard` — live **Coming up** and **TradingDay timeline news marks**
- `http://localhost:3000/dashboard/news` — live **Next big release**
- `http://localhost:3000/dashboard/fedwatch` — live **US rate, statement, FOMC dates, and market-implied odds**
- `http://localhost:3000/dashboard/analyzer` — live **Gemini Vision Chart Analyzer** (reads `geminikey` from `.env`)
- `http://localhost:3000/api/live/dashboard` — inspect the raw JSON served to the UI
- `http://localhost:3000/api/cron/run?job=all` — trigger crons over HTTP locally

### Step C — Optional local auto-scheduler
Keep crons refreshing automatically while developing locally:
```bash
npm run cron:watch
```

### Optional `.env` variables
- `geminikey=...` — Google AI Studio API key for `/api/analyze` (already read automatically)
- `CRON_SECRET=...` — required in production (`NODE_ENV=production`) to authorize `/api/cron/run`
- `ANALYZER_UNLIMITED=1` — optional for local dev testing if you want to bypass daily check limits
- `CACHE_DIR=...` — optional custom path for cache JSON files (defaults to `./data/cache`)

---

## 2. Hostinger Production Cron Setup

### Option A — CLI Cron Jobs (Hostinger Business Shared hPanel or KVM VPS)
Point each cron at your project directory (e.g. `/home/USER/alpha-traders`):

| Job | Recommended Schedule | Command |
|---|---|---|
| Calendar | Every hour (`5 * * * *`) | `cd /path/to/alpha-traders && node scripts/crons/calendar.mjs` |
| FedWatch | Every 30 min (`*/30 * * * *`) | `cd /path/to/alpha-traders && node scripts/crons/fedwatch.mjs` |
| Sentiment | Every 30 min (`10,40 * * * *`) | `cd /path/to/alpha-traders && node scripts/crons/sentiment.mjs` |
| Fed Rate & Dates | Every 6 hours (`15 */6 * * *`) | `cd /path/to/alpha-traders && node scripts/crons/fed.mjs` |

> FairEconomy limits calendar downloads to **2 requests per 5 minutes per IP** (updates hourly), and Myfxbook free API allows **100 requests per 24 hours** (every 30 min = 48 calls/day).

### Option B — HTTP Cron Trigger (if your Hostinger hPanel prefers `curl`)
Set `CRON_SECRET=your-long-random-secret` in your production environment, then schedule:
```bash
# Every hour at :05
5 * * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://yourdomain.com/api/cron/run?job=calendar" > /dev/null

# Every 30 minutes
*/30 * * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://yourdomain.com/api/cron/run?job=fedwatch" > /dev/null

# Every 30 minutes (offset by 10m)
10,40 * * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://yourdomain.com/api/cron/run?job=sentiment" > /dev/null

# Every 6 hours at :15
15 */6 * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://yourdomain.com/api/cron/run?job=fed" > /dev/null
```
