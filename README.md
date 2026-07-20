# device-catalog-api

## What this application does

`device-catalog-api` is a lightweight Express REST API that exposes medical device catalog data over HTTP. It wraps [`device-catalog-core`](../device-catalog-core), which scrapes Medtronic cardiac-rhythm product pages, normalizes the results, and stores them in SQLite.

You can:

- List all devices (auto-scrapes Medtronic if the database is empty)
- Search/filter devices by type, name, or model number
- Fetch a single device by ID
- Trigger an on-demand scrape that upserts fresh data into the database

## Tech stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Language | TypeScript |
| HTTP framework | Express 5 |
| Core library | `device-catalog-core` |
| Persistence | SQLite via `better-sqlite3` (handled in core) |
| Scraping | Cheerio + Coveo search (handled in core) |
| Dev tooling | `tsx` (watch mode), Jest, Supertest |

## How to run it locally

### Prerequisites

- Node.js 18+ recommended
- Check out at `../device-catalog-core` (this API depends on it via `file:../device-catalog-core`)

### Step-by-step

1. **Build the core library** (required before installing the API):

```bash
cd ../device-catalog-core
npm install
npm run build
```

2. **Install API dependencies**:

```bash
cd ../device-catalog-api
npm install
```

3. **Start in development mode** (TypeScript, auto-reload):

```bash
npm run dev
```

Or build and run the compiled output:

```bash
npm run build
npm start
```

4. **Confirm the server is up** (default port `3001`):

```bash
curl http://localhost:3001/health
```

Expected response shape:

```json
{ "status": "ok", "timestamp": "2026-07-20T04:50:00.000Z" }
```

### Optional environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | HTTP listen port |
| `DB_PATH` | `./data/devices.db` | SQLite database file path |
| `MEDTRONIC_URL` | Medtronic cardiac-rhythm products page | Source URL used by the scraper |
| `SCRAPE_TIMEOUT_MS` | `30000` | Scrape HTTP timeout in milliseconds |

Example:

```bash
PORT=4000 DB_PATH=./data/devices.db npm run dev
```

### Tests

```bash
npm test
npm run test:coverage
```

## Available APIs

Base URL (local default): `http://localhost:3001`

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check (no DB required) |
| `GET` | `/api/devices` | Return all devices; auto-scrapes if DB is empty |
| `GET` | `/api/devices/search` | Filter devices by optional query params |
| `GET` | `/api/devices/:id` | Return a single device by numeric ID |
| `POST` | `/api/scrape` | Force a full Medtronic scrape and upsert into DB |

### Search query parameters

All parameters on `GET /api/devices/search` are optional:

| Param | Type | Notes |
|-------|------|--------|
| `type` | string | Must be one of: `Pacer`, `ICD`, `Loop` (case-sensitive) |
| `name` | string | Device name filter |
| `modelNumber` | string | Model number filter |

### Device response shape

```json
{
  "id": 1,
  "name": "Azure MRI SureScan",
  "url": "https://www.medtronic.com/...",
  "description": "A pacemaker",
  "type": "Pacer",
  "models": [{ "modelNumber": "W3DR01", "connectors": 2 }],
  "scrapedAt": "2026-07-20T04:50:00.000Z"
}
```

### Error responses

| Status | When |
|--------|------|
| `400` | Invalid `type` query param, or non-numeric `:id` |
| `404` | Device ID not found |
| `502` | Medtronic site unreachable or page parse failure |
| `500` | Unexpected server error |

Errors are returned as JSON, for example:

```json
{ "error": "id must be a numeric value" }
```

## Sample API requests

### Health check

```bash
curl http://localhost:3001/health
```

### List all devices

```bash
curl http://localhost:3001/api/devices
```

Example response:

```json
{
  "data": [
    {
      "id": 1,
      "name": "Azure MRI SureScan",
      "url": "https://www.medtronic.com/...",
      "description": "A pacemaker",
      "type": "Pacer",
      "models": [{ "modelNumber": "W3DR01" }],
      "scrapedAt": "2026-07-20T04:50:00.000Z"
    }
  ],
  "count": 1
}
```

### Search / filter devices

```bash
# By type
curl "http://localhost:3001/api/devices/search?type=ICD"

# By name
curl "http://localhost:3001/api/devices/search?name=Azure"

# Combined filters
curl "http://localhost:3001/api/devices/search?type=ICD&name=Azure&modelNumber=W3DR01"
```

### Get device by ID

```bash
curl http://localhost:3001/api/devices/1
```

Example response:

```json
{
  "data": {
    "id": 1,
    "name": "Azure MRI SureScan",
    "url": "https://www.medtronic.com/...",
    "description": "A pacemaker",
    "type": "Pacer",
    "models": [{ "modelNumber": "W3DR01" }],
    "scrapedAt": "2026-07-20T04:50:00.000Z"
  }
}
```

### Trigger an on-demand scrape

```bash
curl -X POST http://localhost:3001/api/scrape
```

Example response:

```json
{
  "data": {
    "inserted": 5,
    "updated": 2,
    "scrapedAt": "2026-07-20T04:50:00.000Z"
  }
}
```
