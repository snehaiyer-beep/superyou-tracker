# SuperYou Order Visibility & Lost-Value Tracker (prototype)

Prototype for the Mesa AI Lab "SuperYou" problem statement. **All data is synthetic.**

- `gen.mjs` - generates 140 synthetic purchase orders, the weekly/channel/warehouse baseline, and tags each loss with an owner + reason (Gemini if `GEMINI_API_KEY` is set, keyword fallback otherwise). Writes `data.json`.
- `index.html` - dashboard (order, week and cause level) with a WhatsApp share button.
- `api/digest.js` - Resend email digest, manual trigger only: `/api/digest?key=$CRON_SECRET`.

Run: `node --env-file=.env gen.mjs`, then serve the folder statically. Env vars: `GEMINI_API_KEY` (optional), `RESEND_API_KEY`, `DIGEST_TO`, `CRON_SECRET`.
