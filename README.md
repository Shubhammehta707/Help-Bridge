# ScamShield AI

A one-hour hackathon MVP for the PromptWars x Quad Bengaluru "Fraud Shield: Fighting AI-Powered Scams" challenge.

## Features
- Analyze SMS, WhatsApp, email and other message text.
- Explainable heuristic risk score (0–100).
- Detects common scam signals: OTP/PIN requests, payment pressure, threats, urgency, suspicious links, impersonation, secrecy and unrealistic offers.
- Gives practical next steps.
- Includes five demo messages.
- No API key, account, database or backend required. Analysis runs locally in the browser.

## Run locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

The production-ready static site is generated in `dist/`.

## Deploy to Vercel
1. Create a public GitHub repository and push this project.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Deploy.

No environment variables are needed.

## Important limitations
This version uses transparent keyword/rule-based heuristics, not a trained AI model. The score is an indicative risk score, not a probability or guarantee. A low score does not prove a message is safe, and scammers can evade keyword checks. Do not enter real OTPs, passwords, card details or other sensitive information. Do not use this as a replacement for bank or law-enforcement advice.

## Challenge fit
The MVP focuses on the **approach** stage: suspicious SMS and WhatsApp messages reaching a person. It helps users spot warning signs before money or data is lost. The UI and project are in English, as requested in the event brief.
