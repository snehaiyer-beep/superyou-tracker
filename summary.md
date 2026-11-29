# SuperYou Order Visibility & Lost-Value Tracker - prototype summary

Synthetic data (Mesa AI Lab problem statement prototype), as of 2026-11-27. Live demo: https://superyou-tracker.vercel.app

**Totals:** raised ₹5,72,62,900, accepted ₹4,07,74,400, pending ₹1,06,42,000, lost ₹58,46,500 (12.5% of settled). Reason and owner buckets each reconcile to exactly ₹58,46,500. 16 open POs at risk. AI loss-tag accuracy 93% (55/59).

**Handoffs tracked:** Manufacturer Dispatch > SuperYou WH Inward > Dispatch to Buyer > In-Transit > Buyer Appointment > GRN Accepted. Open POs by current handoff: Manufacturer Dispatch: 5 open POs; SuperYou WH Inward: 5 open POs; Dispatch to Buyer: 3 open POs; In-Transit: 10 open POs; Buyer Appointment: 2 open POs.

### Week
| Week | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| W1 | ₹1,63,93,100 | ₹1,46,38,308 | ₹0 | ₹17,54,792 |
| W2 | ₹2,07,42,300 | ₹1,79,41,889 | ₹0 | ₹28,00,411 |
| W3 | ₹1,01,54,000 | ₹76,33,061 | ₹14,93,900 | ₹10,27,039 |
| W4 | ₹99,73,500 | ₹5,61,142 | ₹91,48,100 | ₹2,64,258 |

### Channel
| Channel | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| Amazon | ₹1,29,19,400 | ₹1,02,22,262 | ₹11,65,600 | ₹15,31,538 |
| BigBasket | ₹1,29,05,700 | ₹93,76,380 | ₹25,69,400 | ₹9,59,920 |
| Blinkit | ₹1,20,33,500 | ₹68,85,915 | ₹37,10,200 | ₹14,37,385 |
| Instamart | ₹98,83,100 | ₹85,26,700 | ₹1,47,000 | ₹12,09,400 |
| Zepto | ₹95,21,200 | ₹57,63,143 | ₹30,49,800 | ₹7,08,257 |

### Warehouse
| Warehouse | Raised | Accepted | Pending | Lost |
|---|---|---|---|---|
| Bangalore | ₹1,79,10,800 | ₹1,35,47,288 | ₹26,53,200 | ₹17,10,312 |
| Bhiwandi | ₹1,19,34,100 | ₹87,67,509 | ₹18,72,100 | ₹12,94,491 |
| Gurgaon | ₹1,34,49,000 | ₹89,35,720 | ₹30,28,400 | ₹14,84,880 |
| Hyderabad | ₹1,39,69,000 | ₹95,23,883 | ₹30,88,300 | ₹13,56,817 |

### Lost value by reason (AI-tagged)
- buyer refusal (owner: Buyer): ₹15,01,589
- short supply (owner: Supply): ₹14,02,325
- transit damage (owner: Logistics): ₹9,89,025
- missed slot (owner: Logistics): ₹9,53,860
- short shelf life (owner: Quality): ₹5,51,430
- price mismatch (owner: Sales/Finance): ₹4,48,271

### At-risk open POs
- PO-4106 (Instamart, slot 2026-11-29, ₹1,47,000): SLA lead-time breach -> Expedite dispatch
- PO-4111 (Blinkit, slot 2026-11-28, ₹2,48,100): SLA lead-time breach -> Expedite dispatch
- PO-4126 (Blinkit, slot 2026-11-27, ₹7,02,100): SLA lead-time breach -> Call carrier and rebook slot with buyer
- PO-4132 (Blinkit, slot none, ₹6,01,900): Appointment slot unconfirmed -> Escalate buyer slot
- PO-4136 (Zepto, slot 2026-11-29, ₹4,61,300): SLA lead-time breach -> Expedite dispatch
- PO-4145 (Zepto, slot 2026-11-29, ₹2,64,000): SLA lead-time breach -> Expedite dispatch
- PO-4147 (Zepto, slot 2026-11-28, ₹3,66,000): SLA lead-time breach -> Expedite dispatch
- PO-4158 (Zepto, slot 2026-11-28, ₹7,31,200): SLA lead-time breach -> Expedite dispatch
- PO-4164 (Blinkit, slot 2026-12-01, ₹4,48,500): WH stock allocation short -> Reallocate from Hyderabad WH
- PO-4181 (Zepto, slot 2026-11-30, ₹2,67,700): WH stock allocation short -> Reallocate from Bangalore WH
- PO-4199 (Blinkit, slot 2026-12-01, ₹2,54,800): WH stock allocation short -> Split-ship balance / top up from factory batch
- PO-4202 (Amazon, slot 2026-11-29, ₹1,17,300): SLA lead-time breach -> Expedite dispatch
- PO-4220 (Blinkit, slot 2026-11-27, ₹7,13,900): SLA lead-time breach -> Call carrier and rebook slot with buyer
- PO-4232 (BigBasket, slot 2026-11-27, ₹5,75,800): SLA lead-time breach -> Expedite dispatch
- PO-4233 (BigBasket, slot none, ₹3,50,400): Appointment slot unconfirmed -> Escalate buyer slot
- PO-4239 (BigBasket, slot 2026-11-27, ₹3,28,400): SLA lead-time breach -> Call carrier and rebook slot with buyer
