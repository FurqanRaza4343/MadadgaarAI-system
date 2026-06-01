# Madadgar AI — FastAPI Backend

## Setup

```bash
pip install -r backend/requirements.txt
```

`.env` (project root):

```
SUPABASE_URL=https://vjoprhriwiukszwkihmu.supabase.co
SUPABASE_KEY=your_publishable_or_service_role_key
GEMINI_API_KEY=optional_for_ai_intent
DATA_DIR=data/scraped
FASTAPI_URL=http://127.0.0.1:8000
```

## Import scraped JSON (17 files → Supabase)

```bash
python backend/scripts/import_via_rest.py
```

## Run API

```bash
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/stats` | Provider counts by city |
| GET | `/api/v1/search/providers` | Filter by city, category, lat/lng |
| POST | `/api/v1/search/providers` | Same (body) |
| POST | `/api/v1/match` | AI match + Roman Urdu explanation |
| POST | `/api/v1/bookings/simulate` | Booking simulation + follow-ups |

## Frontend proxy

Vite `server.ts` proxies:

- `POST /api/match-providers` → FastAPI `/api/v1/match`
- `GET /api/search-providers` → FastAPI `/api/v1/search/providers`
