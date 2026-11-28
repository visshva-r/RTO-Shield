# RTO Shield

**Team Think Loop** — Code to Cart Buildathon (KartAI × CodeXcelerate)

Pre-ship COD RTO risk scoring + WhatsApp intervention copilot for Indian Instagram / WhatsApp D2C sellers.

**Live demo:** [https://rto-shield-visshva.vercel.app/](https://rto-shield-visshva.vercel.app/)

## Demo flow

1. Load **High / Medium / Low** sample order or paste chat text
2. **Hybrid risk signals** (rules) + **Gemini** narrative → score, ₹ at risk
3. Copy or open WhatsApp recovery (`wa.me`)
4. Classify buyer reply → risk drops → **₹ saved** on order + queue

## Local setup

```bash
npm install
cp .env.example .env.local   # GEMINI_API_KEY from https://aistudio.google.com/apikey
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

1. Push repo to GitHub: `github.com/visshva-r/RTO-Shield`
2. [vercel.com/new](https://vercel.com/new) → Import repository
3. Framework: **Next.js** (auto-detected)
4. **Environment variables:** `GEMINI_API_KEY` = your Google AI Studio key
5. Deploy → test **Analyze** shows **AI** badge

Optional: `GEMINI_MODEL=gemini-3.8-flash` (default in code)

## Stack

Next.js 16 · TypeScript · Tailwind · Gemini API · Hybrid rule signals · Vercel

## Author

Visshva R — solo (Think Loop)