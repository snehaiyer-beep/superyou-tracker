// Generates synthetic SuperYou PO data, baseline, tags losses (Gemini or keyword fallback), writes data.json
// Run: node --env-file=.env gen.mjs   (GEMINI_API_KEY optional)
import { writeFileSync } from "node:fs";

const ASOF = "2026-11-27";
const D = (s) => new Date(s + "T00:00:00Z");
const add = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const wk = (d) => "W" + (Math.floor(diff(d, "2026-11-02") / 7) + 1);

const CHANNELS = ["Blinkit", "Zepto", "Instamart", "Amazon", "BigBasket"];
const SY_WH = ["Bhiwandi", "Gurgaon", "Bangalore", "Hyderabad"];
const DCS = ["Mumbai", "Delhi NCR", "Bengaluru", "Hyderabad", "Pune", "Kolkata"];

// true causes (ground truth used only to score the tagger) + messy remark templates
const CAUSES = {
  short_supply: { owner: "Supply", w: 3, remarks: ["Only 80 of 100 cartons dispatched, stock short at wh", "short supply, factory batch delayed, partial dispatch", "qty kam tha - 60% hi bheja gaya, baaki production mein", "PO partially fulfilled, SKU out of stock at dispatch"] },
  missed_slot: { owner: "Logistics", w: 3, remarks: ["truck reached after appointment slot, gate refused unloading", "vehicle late by 6hrs, slot lapsed, buyer rejected GRN", "delivery slot miss ho gaya, driver traffic mein phasa", "arrived next day, appointment expired, rescheduled & partially cancelled"] },
  transit_damage: { owner: "Logistics", w: 2, remarks: ["15 cartons crushed in transit, rejected at gate", "boxes wet/damaged on arrival, buyer QC rejected", "transit mein damage, cartons phat gaye, GRN short", "damaged cartons found at unloading, deducted from GRN"] },
  short_shelf_life: { owner: "Quality", w: 2, remarks: ["rejected - remaining shelf life below 60%", "near expiry batch, buyer refused 25 cartons", "shelf life kam hai, QC ne reject kiya", "expiry date too close, not accepted by warehouse"] },
  price_mismatch: { owner: "Sales/Finance", w: 1.5, remarks: ["invoice rate does not match PO price, GRN held for those lines", "MRP mismatch on 3 SKUs, buyer did not accept", "rate difference in invoice vs PO, lines rejected", "price galat tha invoice me, accept nahi hua"] },
  buyer_refusal: { owner: "Buyer", w: 1.5, remarks: ["buyer warehouse at capacity, refused part of the load", "DC full, unloading stopped, balance returned", "buyer ne extra qty accept nahi ki, PO already closed", "warehouse no space, buyer cancelled remaining qty"] },
};
const REASONS = Object.keys(CAUSES);
const OWNERS = [...new Set(Object.values(CAUSES).map((c) => c.owner))];
const wpick = () => { let t = Object.values(CAUSES).reduce((s, c) => s + c.w, 0) * rnd(); for (const k of REASONS) { t -= CAUSES[k].w; if (t <= 0) return k; } return REASONS[0]; };

const pos = [];
for (let i = 0; i < 140; i++) {
  const raised = add("2026-11-02", Math.floor(rnd() * 25));
  const ch = pick(CHANNELS), wh = pick(SY_WH), dc = pick(DCS);
  const ordered = Math.round((50 + rnd() * 750) * 1000 / 100) * 100;
  let appt = add(raised, 3 + Math.floor(rnd() * 4));
  const delivered = diff(appt, ASOF) < 0;
  const po = { id: "PO-" + (4100 + i), channel: ch, warehouse: wh, buyer_dc: dc, raised, week: wk(raised), ordered, appointment: appt };
  if (delivered) {
    po.stage = "GRN done";
    const lossy = rnd() < 0.5;
    if (lossy) {
      const r = wpick(), frac = 0.06 + rnd() * 0.34;
      po.accepted = Math.round(ordered * (1 - frac)); po.true_reason = r; po.remark = pick(CAUSES[r].remarks);
    } else { po.accepted = ordered; po.remark = pick(["all cartons received ok", "GRN complete, no issues", "full qty accepted", ""]); }
    po.pending = 0;
  } else {
    po.accepted = 0; po.pending = ordered;
    const dd = diff(appt, ASOF);
    po.stage = rnd() < 0.2 ? "Dispatched" : dd <= 3 && rnd() < 0.6 ? "In transit" : pick(["Dispatched", "In transit", "Appointment booked"]);
    if (rnd() < 0.18) po.appointment = null;
    po.dispatched = Math.round(ordered * (rnd() < 0.25 ? 0.7 + rnd() * 0.22 : 1));
    po.remark = "";
  }
  pos.push(po);
}

// ---- at-risk rules for open POs
for (const p of pos) {
  if (p.stage === "GRN done") continue;
  const dd = p.appointment ? diff(p.appointment, ASOF) : diff(add(p.raised, 5), ASOF);
  const why = [];
  if (!p.appointment) why.push(`No appointment booked, due in ~${Math.max(dd, 0)}d`);
  if (p.stage === "Dispatched" && p.appointment && dd <= 2) why.push(`Still only dispatched, slot in ${dd}d`);
  if (p.stage === "In transit" && p.appointment && dd <= 0) why.push("Slot is today/passed, still in transit");
  if (p.dispatched < p.ordered * 0.95) why.push(`Short dispatch: ${Math.round((p.dispatched / p.ordered) * 100)}% of PO`);
  p.risk = why;
}

// ---- tag losses
const lossy = pos.filter((p) => p.stage === "GRN done" && p.accepted < p.ordered);
const KW = [["short_supply", /short supply|stock|partial|kam tha|out of stock|production/i], ["missed_slot", /slot|late|appointment|traffic|next day/i], ["transit_damage", /damage|crush|wet|phat/i], ["short_shelf_life", /shelf|expiry|near expiry/i], ["price_mismatch", /price|rate|mrp|invoice/i], ["buyer_refusal", /capacity|full|no space|cancel|extra qty|refus/i]];
const kwTag = (t) => (KW.find(([, re]) => re.test(t)) || ["short_supply"])[0];
let method = "keyword fallback";
const tags = {};
if (process.env.GEMINI_API_KEY) {
  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = `Classify each B2B delivery remark into exactly one reason from ${JSON.stringify(REASONS)}. Remarks may be Hinglish. Return JSON array [{"id","reason"}].\n` + JSON.stringify(lossy.map((p) => ({ id: p.id, remark: p.remark })));
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
    const j = await r.json();
    for (const x of JSON.parse(j.candidates[0].content.parts[0].text)) if (REASONS.includes(x.reason)) tags[x.id] = x.reason;
    method = model;
  } catch (e) { console.warn("Gemini failed, using keyword fallback:", e.message); }
}
let ok = 0;
for (const p of lossy) {
  p.tag_reason = tags[p.id] || kwTag(p.remark);
  p.tag_owner = CAUSES[p.tag_reason].owner;
  p.loss = p.ordered - p.accepted;
  if (p.tag_reason === p.true_reason) ok++;
}

// ---- baseline aggregates
const agg = (key) => {
  const m = {};
  for (const p of pos) {
    const k = p[key]; m[k] ??= { key: k, raised: 0, accepted: 0, pending: 0, lost: 0 };
    m[k].raised += p.ordered; m[k].accepted += p.accepted; m[k].pending += p.pending; m[k].lost += p.ordered - p.accepted - p.pending;
  }
  return Object.values(m).sort((a, b) => (a.key > b.key ? 1 : -1));
};
const byReason = {}, byOwner = {};
for (const p of lossy) { byReason[p.tag_reason] = (byReason[p.tag_reason] || 0) + p.loss; byOwner[p.tag_owner] = (byOwner[p.tag_owner] || 0) + p.loss; }
const atRisk = pos.filter((p) => p.risk?.length);
const out = { asof: ASOF, synthetic: true, taggerMethod: method, accuracy: { correct: ok, total: lossy.length, pct: Math.round((ok / lossy.length) * 100) }, weeks: agg("week"), channels: agg("channel"), warehouses: agg("warehouse"), byReason, byOwner, reasons: Object.fromEntries(REASONS.map((r) => [r, CAUSES[r].owner])), atRisk: atRisk.length, pos };
writeFileSync(new URL("./data.json", import.meta.url), JSON.stringify(out));
const t = out.weeks.reduce((s, w) => ({ r: s.r + w.raised, a: s.a + w.accepted, l: s.l + w.lost }), { r: 0, a: 0, l: 0 });
console.log(`POs ${pos.length} | raised ${t.r} accepted ${t.a} lost ${t.l} (${((t.l / (t.r - 0)) * 100).toFixed(1)}% incl. pending-adjusted) | at-risk ${atRisk.length} | tagger ${method} acc ${out.accuracy.pct}%`);
