# RTO Shield

**Team Think Loop** — Code to Cart Buildathon (KartAI × CodeXcelerate)

Pre-ship COD RTO risk scoring + WhatsApp intervention copilot for Indian Instagram / WhatsApp D2C sellers.

## Demo flow

1. Paste a messy chat order
2. Get risk score (0–100) + top reasons + recommendation
3. Copy or open WhatsApp recovery message (`wa.me`)
4. Paste buyer reply → AI/rules update risk and order status

Works **without** Gemini (heuristics). Set `GEMINI_API_KEY` for full LLM extraction + messaging.

## Setup

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

Next.js · TypeScript · Tailwind · Gemini API (optional) · Vercel

## Author

Visshva R — solo (Think Loop)