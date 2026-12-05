# HelpBridge

HelpBridge helps users identify possible scams across messages, URLs, and voice recordings.

## Features

- Analyze SMS, WhatsApp, email, and other message text with multilingual guidance.
- Explainable risk scores, suspicious indicators, and practical safety steps.
- Inspect URLs for lookalike domains, suspicious subdomains, shorteners, IP hosts, and HTTP/HTTPS use without opening the submitted site.
- Analyze voice recordings and transcripts.
- Use an offline heuristic analyzer when Gemini is unavailable.
- Review and export browser-local scan history.

Automated results are indicators, not verified malicious-site detection or guarantees of safety.

## Requirements

- Node.js 18 or newer
- A Gemini API key for AI-powered analysis (offline analysis remains available without one)

## Local development

```bash
npm install
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env` to a valid Google AI Studio key. Keep `.env` private; it is ignored by Git. Do not use a `VITE_` prefix or put the key in frontend code.

```bash
npm run dev
```

Open <http://localhost:3000>. The Express server loads `.env` from the directory containing `server.ts`, regardless of its current working directory. `GET /api/health` reports whether the key was loaded and the Gemini client initialized without returning the key.

`POST /api/analyze-url` uses the official `@google/genai` SDK with `gemini-4-hydrogen`. If Gemini is unavailable, the URL Analyzer displays clearly labelled offline analysis and offers a retry.

## Environment variables in CI and deployments

The key must be set in the environment of the running backend. A GitHub repository secret does not automatically become a runtime environment variable. In GitHub Actions, add `GEMINI_API_KEY` under **Settings → Secrets and variables → Actions**, then explicitly pass it to the relevant job or deployment step:

```yaml
env:
  GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
```

For a deployed Node.js service, configure `GEMINI_API_KEY` in the service's server-side environment settings and restart or redeploy. The server listens on the platform-provided `PORT`, falling back to `3000`.

## Deploying to Vercel

The frontend is a Vite static build. `api/health.ts`, `api/analyze.ts`, `api/analyze-url.ts`, and `api/analyze-voice.ts` expose the existing Express routes as Vercel Node.js Functions. `vercel.json` sends client-side routes to `index.html` while excluding `/api/*`.

In the Vercel project settings, use:

- **Framework Preset:** Vite
- **Root Directory:** the project root
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

Add `GEMINI_API_KEY` under **Settings → Environment Variables** for each environment where AI analysis should run (Production and Preview as needed), then redeploy. Keep it server-side; do not prefix it with `VITE_`. Local `.env` and `.env.local` files are ignored by Git. The offline URL analyzer remains available if the deployment has no key or Gemini is unavailable.

## Production

```bash
npm run build
npm start
```

The frontend assets are generated in `dist/`; the Express server serves the API and production frontend.

## Safety and privacy

- Never commit `.env` or paste a real API key into source, frontend variables, issues, or chat.
- If a key has been shared or committed, revoke it and create a replacement.
- URL inspection does not visit the submitted website. DNS/RDAP lookups, when available, are metadata checks only.
- Do not share OTPs, passwords, payment details, or other sensitive information. This tool is not a replacement for bank or law-enforcement advice.
