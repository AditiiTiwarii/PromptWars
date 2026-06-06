# WellMind - Mental Wellness Tracker

WellMind helps students preparing for high-pressure exams (NEET, JEE, CUET, UPSC, GATE, and board exams) monitor mood, identify stress triggers, reflect on emotions, and receive personalized wellness support.

## Features

- Daily check-in with mood, energy, emotions, triggers, and reflection
- Local dashboard with mood trend, streak, low-mood days, and top triggers
- Personalized wellness plan from Gemini via secure server endpoint
- Automatic fallback support when AI is unavailable (never a dead end)
- Crisis-language detection with India-focused helplines
- Privacy-first storage: check-ins stay in localStorage; only compact summary is sent to `/api/support`

## Tech Stack

- Frontend: React 19 + TypeScript + Vite
- Backend: Express running locally and as Vercel Serverless Function
- AI: Google Gen AI SDK (`@google/generative-ai`) with structured JSON outputs validated via Zod
- Testing: Vitest + Testing Library

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Copy env file and set your Gemini key:

```bash
cp .env.example .env
```

3. Start backend (terminal 1):

```bash
npm run dev:server
```

4. Start frontend (terminal 2):

```bash
npm run dev
```

The Vite dev server proxies `/api/*` to the local Express server.

## Environment Variables

- `GEMINI_API_KEY` required in production for AI support
- `GEMINI_MODEL` optional, defaults to `gemini-1.5-flash`
- `PORT` local backend port (default `8788`)
- `ALLOWED_ORIGINS` comma-separated CORS origins for local backend

## Quality Gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Vercel Deployment

1. Push this project to GitHub.
2. Import repo in Vercel (`New Project -> Import Git Repository`).
3. Add environment variables in Vercel project settings:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (optional)
4. Deploy.

`vercel.json` is already configured for a Vite build and the serverless API route at `api/[...path].ts`.

## Safety Note

WellMind is not a medical or emergency service. In emergencies, call `112` or contact Tele-MANAS (`14416`).
