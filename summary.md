# SuperYou Order Visibility & Lost-Value Tracker - prototype summary

Synthetic data (Mesa AI Lab problem statement prototype), as of 2026-11-27. Live demo: https://superyou-tracker.vercel.app

**Totals:** raised Rs 5,72,62,900, accepted Rs 4,07,74,400, pending Rs 1,06,42,000, lost Rs 58,46,500 (12.5% of settled). 16 open POs at risk. AI loss-tag accuracy 93% (55/59).

**What it does:** order level (status + at-risk flag before appointment), week level (raised/accepted/pending/lost), cause level (AI tags each loss with an owner and a reason from delivery remarks). Also: WhatsApp share button, Resend email digest.

### Week
| Week | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| W1 | Rs 1,63,93,100 | Rs 1,46,38,308 | Rs 0 | Rs 17,54,792 |
| W2 | Rs 2,07,42,300 | Rs 1,79,41,889 | Rs 0 | Rs 28,00,411 |
| W3 | Rs 1,01,54,000 | Rs 76,33,061 | Rs 14,93,900 | Rs 10,27,039 |
| W4 | Rs 99,73,500 | Rs 5,61,142 | Rs 91,48,100 | Rs 2,64,258 |

### Channel
| Channel | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| Amazon | Rs 1,29,19,400 | Rs 1,02,22,262 | Rs 11,65,600 | Rs 15,31,538 |
| BigBasket | Rs 1,29,05,700 | Rs 93,76,380 | Rs 25,69,400 | Rs 9,59,920 |
| Blinkit | Rs 1,20,33,500 | Rs 68,85,915 | Rs 37,10,200 | Rs 14,37,385 |
| Instamart | Rs 98,83,100 | Rs 85,26,700 | Rs 1,47,000 | Rs 12,09,400 |
| Zepto | Rs 95,21,200 | Rs 57,63,143 | Rs 30,49,800 | Rs 7,08,257 |

### Warehouse
| Warehouse | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| Bangalore | Rs 1,79,10,800 | Rs 1,35,47,288 | Rs 26,53,200 | Rs 17,10,312 |
| Bhiwandi | Rs 1,19,34,100 | Rs 87,67,509 | Rs 18,72,100 | Rs 12,94,491 |
| Gurgaon | Rs 1,34,49,000 | Rs 89,35,720 | Rs 30,28,400 | Rs 14,84,880 |
| Hyderabad | Rs 1,39,69,000 | Rs 95,23,883 | Rs 30,88,300 | Rs 13,56,817 |

### Lost value by reason (AI-tagged)
- buyer refusal (owner: Buyer): Rs 15,01,589
- short supply (owner: Supply): Rs 14,02,325
- transit damage (owner: Logistics): Rs 9,89,025
- missed slot (owner: Logistics): Rs 9,53,860
- short shelf life (owner: Quality): Rs 5,51,430
- price mismatch (owner: Sales/Finance): Rs 4,48,271

### At-risk open POs
- PO-4106 (Instamart, Dispatched, slot 2026-11-29, Rs 1,47,000): Still only dispatched, slot in 2d
- PO-4111 (Blinkit, Dispatched, slot 2026-11-28, Rs 2,48,100): Still only dispatched, slot in 1d
- PO-4126 (Blinkit, In transit, slot 2026-11-27, Rs 7,02,100): Slot is today/passed, still in transit
- PO-4132 (Blinkit, Appointment booked, slot none, Rs 6,01,900): No appointment booked, due in ~2d
- PO-4136 (Zepto, Dispatched, slot 2026-11-29, Rs 4,61,300): Still only dispatched, slot in 2d
- PO-4145 (Zepto, Dispatched, slot 2026-11-29, Rs 2,64,000): Still only dispatched, slot in 2d
- PO-4147 (Zepto, Dispatched, slot 2026-11-28, Rs 3,66,000): Still only dispatched, slot in 1d
- PO-4158 (Zepto, Dispatched, slot 2026-11-28, Rs 7,31,200): Still only dispatched, slot in 1d
- PO-4164 (Blinkit, Dispatched, slot 2026-12-01, Rs 4,48,500): Short dispatch: 80% of PO
- PO-4181 (Zepto, In transit, slot 2026-11-30, Rs 2,67,700): Short dispatch: 81% of PO
- PO-4199 (Blinkit, Appointment booked, slot 2026-12-01, Rs 2,54,800): Short dispatch: 83% of PO
- PO-4202 (Amazon, Dispatched, slot 2026-11-29, Rs 1,17,300): Still only dispatched, slot in 2d
- PO-4220 (Blinkit, In transit, slot 2026-11-27, Rs 7,13,900): Slot is today/passed, still in transit
- PO-4232 (BigBasket, Dispatched, slot 2026-11-27, Rs 5,75,800): Still only dispatched, slot in 0d
- PO-4233 (BigBasket, Dispatched, slot none, Rs 3,50,400): No appointment booked, due in ~3d
- PO-4239 (BigBasket, In transit, slot 2026-11-27, Rs 3,28,400): Slot is today/passed, still in transit
