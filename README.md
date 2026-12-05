# HelpBridge

HelpBridge provides message, URL, and voice scam analysis. Gemini requests are made by the server; the API key is never needed in frontend code. URL analysis falls back to structural offline checks if Gemini is unavailable. Neither AI nor offline results confirm that a site is malicious or safe.

## Requirements

- Node.js 18 or newer
- A Gemini API key for AI-powered analysis (offline URL analysis works without one)

## Local development

```bash
npm install
cp .env.example .env
```

Edit `.env` and replace the placeholder with a valid Gemini API key obtained from Google AI Studio:

```dotenv
GEMINI_API_KEY=your_real_key_here
```

Keep `.env` private; it is ignored by Git. Do not use a `VITE_` prefix or put this key in frontend code. The Express server loads `.env` from the directory containing `server.ts` with dotenv, even if the server process starts from a different working directory, and reads `process.env.GEMINI_API_KEY`.

Run the app and open <http://localhost:3000>:

```bash
npm run dev
```

`POST /api/analyze-url` uses the official `@google/genai` SDK and the supported `gemini-4-hydrogen` model. If the key is missing or Gemini fails, the URL Analyzer presents a clearly labelled offline result and offers **Retry AI Analysis**. `GET /api/health` reports whether a key is configured; it never returns the key.

## Environment variables in CI and deployments

The backend needs `GEMINI_API_KEY` in the environment of the running Node.js server. A GitHub repository secret does not automatically become an environment variable on the deployed application.

For GitHub Actions, add `GEMINI_API_KEY` under **Settings → Secrets and variables → Actions**. A workflow must explicitly pass the secret to the process that needs it, for example:

```yaml
env:
  GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
```

For deployment, add `GEMINI_API_KEY` as a server-side environment variable in the hosting platform's application/service settings, then redeploy or restart the service. Also ensure the platform runs this Express backend (`npm start` or `npm run dev`) and routes `/api/*` to it. The server listens on the platform-provided `PORT`, falling back to `3000` locally.

The earlier deployment note mentioned Vercel, but this repository has no Vercel configuration or serverless API adapter. Setting a Vercel environment variable alone does not run this Express server. If deploying to Vercel, deploy/adapt the backend as a Vercel-supported function first, then add `GEMINI_API_KEY` under **Project Settings → Environment Variables** and redeploy. Alternatively, host the existing Express server on a Node.js service and configure the key in that service's environment.

## Production build

```bash
npm run build
npm start
```

The build produces frontend assets in `dist/`; `npm start` runs the Express backend that serves the API and production frontend.

## Security notes

- Never commit `.env` or paste a real API key into source, frontend variables, issues, or chat.
- If a key has been shared or committed, revoke it in Google AI Studio and create a replacement.
- URL inspection does not open or fetch the submitted target website. Public DNS/RDAP lookups, when available, are metadata checks only.
