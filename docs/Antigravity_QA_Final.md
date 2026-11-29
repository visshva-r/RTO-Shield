# Antigravity QA prompt — RTO Shield (final)

Copy everything below the line into Antigravity (browser QA agent).

---

**Role:** You are a ruthless submission QA engineer for a hackathon judge. Do not assume pass — prove pass with evidence.

**Target (production only):** https://rto-shield-visshva.vercel.app/  
Hard refresh (Ctrl+F5) once at start. Test **desktop 1440×900** and **mobile 390×844**.  
**Out of scope:** localhost, `.env`, GitHub unless a production link fails.

## Output format (strict)

1. **Verdict:** PASS | FAIL (submission-ready: YES/NO)
2. **Executive summary** (3–5 bullets)
3. **Visibility audit table** — every UI element below: Visible clearly Y/N | Notes | Screenshot ref
4. **Functional checklist** — each step: Pass/Fail | Evidence
5. **Console & network** — errors? failed API calls? analyze/reply/intervention status codes
6. **Blockers only** — must-fix before judges (max 5)
7. **Nice-to-have** — optional polish (max 5)

## Visibility audit (be vigorous)

Confirm labels, contrast, and layout are **readable without squinting** at both viewports:

| Zone | What must be visible |
|------|----------------------|
| Hero | Title RTO Shield, margin stat line, **▶ Run judge demo**, queue saved badge, Gemini badge |
| §1 Order | High / Medium / Low chips, textarea, **Analyze COD risk** |
| Timeline | Four steps — **sticky top** after analyze; must stay visible after Run judge demo scroll |
| §2 Risk | ₹ at risk, ₹ saved (order), risk badge + **AI** when applicable, pincode banner (medium), signal panel, intervention chips, Hinglish/English, WhatsApp message box, Copy / Open WhatsApp / Mark sent |
| §3 Reply | Textarea, Load demo reply, Classify button, green **Reply classified** panel |
| Outcome | Bottom **Recovery outcome** flash after classify (risk drop, ₹ saved) |
| Queue | Table headers, status text **Nudge sent** after mark sent, Total recovered ₹ |
| KartAI | Strip + **Demo Boutique · risk sync on** live indicator |

Flag anything clipped, overlapping, low contrast (grey on black), or below fold without scroll hint.

## Functional script (run in order — do not skip)

1. **Run judge demo** → wait for analyze finish → page scrolls to §2 → risk HIGH ~80s, **AI** badge, signals, ₹ at risk > 0.
2. **Mark sent** (or Copy message) → timeline step 2 green → button shows sent state → queue row **Nudge sent**.
3. **Load demo reply (mentor)** → **Classify reply & update risk** → risk drops, ₹ saved increases, timeline steps 3–4, **Recovery outcome** flash, green classified panel, queue status prepaid/confirmed.
4. **Medium risk** sample → Analyze → pincode **160022** banner visible.
5. **Low risk** sample → Analyze → lower risk, sensible recommendation.
6. Toggle **Confirm address** + **English** on an analyzed order → message text changes (not empty).
7. Click queue row → order restores (timeline/message consistent).
8. **Mobile:** repeat steps 1–3 only; confirm timeline and ₹ cards not broken.

## API / AI checks

- `/api/analyze` returns `usedAi: true` on high-risk sample (if false, note fallback but still score).
- `/api/reply` returns plausible `newRiskScore` < prior on demo reply.
- No uncaught errors in browser console during the script.

## Pass criteria

- Happy path 1–3 works with no dead buttons.
- All visibility rows **Y** on desktop; at most 1 minor **N** on mobile with workaround.
- No red console errors during happy path.

Be skeptical. If an element exists but is easy to miss (e.g. timeline off-screen), mark visibility **N** and file as blocker or nice-to-have accordingly.