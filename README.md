# Madadgaar AI

Pakistan's trusted home services marketplace — Karachi, Lahore, Islamabad.

AI-powered matching for plumbers, AC technicians, electricians, beauticians, tutors, and cleaners.

## Stack

- React 19 + TypeScript + Vite
- Express (`server.ts`) — API proxy + production static host
- Supabase — providers & bookings
- Clerk — user & worker authentication
- FastAPI (`backend/`) — optional AI match API

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000

Optional FastAPI (second terminal):

```bash
pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --port 8000
```

Copy `.env.example` to `.env` and fill in your keys. **Never commit `.env`.**

## Production deploy

See [docs/DEPLOY.md](docs/DEPLOY.md) and [render.yaml](render.yaml) for Render deployment.

```bash
npm run build
NODE_ENV=production npm start
```

## License

© 2026 Madadgaar AI. All rights reserved.
