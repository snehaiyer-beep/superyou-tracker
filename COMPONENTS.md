# Components

![Components map](docs/components-map.png)

| Part | What it does | Status |
|---|---|---|
| Inputs: Excel PO file, read-only warehouse system, delivery remarks | Production design: join on `po_number + sku_id`, roll up to PO level | Design only |
| `gen.mjs` | Synthetic data (140 POs, 4 weeks), baseline, 6 handoff stages with missing-scan detection, at-risk rules with recommended actions, loss tagging (Gemini in one batch call, keyword fallback, rule for blank remarks), exact-rupee reconciliation check | Built |
| `data.json`, static summary, `summary.md` | Output of `gen.mjs`; the dashboard reads `data.json` | Built |
| `index.html` | Dashboard: week, channel, warehouse, handoff pipeline, at-risk triage, cause and owner, tag audit, all POs, join notes, WhatsApp share | Built |
| `api/digest.js` | Resend email digest, manual trigger only (`?key=`), no schedule | Built, not scheduled, not sent |
| GitHub to Vercel | Every push to `main` redeploys the live site | Built |

All data is synthetic. Tag accuracy (55 of 59) is measured against ground truth created by the generator and uses the keyword tagger; the Gemini path is built but was not run for the submitted version.
