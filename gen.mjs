// Generates synthetic SuperYou PO data, baseline, handoff stages, risk triage, loss tags + audit; writes data.json,
// refreshes the static crawler summary in index.html and summary.md.
// Run: node --env-file=.env gen.mjs   (GEMINI_API_KEY optional)
import { writeFileSync, readFileSync } from "node:fs";

const ASOF = "2026-11-27";
const D = (s) => new Date(s + "T00:00:00Z");
const add = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const cap = (s) => (s > ASOF ? ASOF : s);
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const wk = (d) => "W" + (Math.floor(diff(d, "2026-11-02") / 7) + 1);
// second, independent RNG for fields added later, so the original PO values never change
let seed2 = 7;
const r2 = () => ((seed2 = (seed2 * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const p2 = (a) => a[Math.floor(r2() * a.length)];

const CHANNELS = ["Blinkit", "Zepto", "Instamart", "Amazon", "BigBasket"];
const SY_WH = ["Bhiwandi", "Gurgaon", "Bangalore", "Hyderabad"];
const DCS = ["Mumbai", "Delhi NCR", "Bengaluru", "Hyderabad", "Pune", "Kolkata"];
const NEAR = { Mumbai: "Bhiwandi", Pune: "Bhiwandi", "Delhi NCR": "Gurgaon", Kolkata: "Gurgaon", Bengaluru: "Bangalore", Hyderabad: "Hyderabad" };
const STAGES = ["Manufacturer Dispatch", "SuperYou WH Inward", "Dispatch to Buyer", "In-Transit", "Buyer Appointment", "GRN Accepted"];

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
const OWNER = { ...Object.fromEntries(REASONS.map((r) => [r, CAUSES[r].owner])), unclassified: "Unassigned" };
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

// ---- handoff stages: 6 handoffs, completed count (done), scan dates, missing scans, status notes
const NOTES = ["Awaiting factory QC release", "Truck allocated, ETA pending", "Buyer slot request sent", "Loading in progress"];
for (const p of pos) {
  if (p.stage === "Appointment booked" && !p.appointment) p.stage = "In transit"; // no slot yet => cannot be 'appointment booked'
  const open = p.stage !== "GRN done";
  p.done = !open ? 6 : p.stage === "Dispatched" ? 1 + Math.floor(r2() * 3) : p.stage === "In transit" ? 4 : 5;
  if (!open) {
    p.grn_date = p.true_reason === "missed_slot" ? add(p.appointment, 1) : p.appointment;
    p.dispatched = p.true_reason === "short_supply" ? p.accepted : p.ordered;
  }
  const OFF = [0, 1, 2, 2, 2];
  p.scans = STAGES.map((_, k) => (k >= p.done ? null : k === 5 ? p.grn_date : cap(add(p.raised, OFF[k]))));
  if (p.done >= 4 && r2() < 0.12) { const k = 1 + Math.floor(r2() * 3); if (k < p.done - 1) p.scans[k] = null; }
  p.missing = p.scans.map((x, k) => (x === null && k < p.done ? k : -1)).filter((k) => k >= 0);
  p.note = open && r2() < 0.55 ? p2(NOTES) : "";
  if (p.true_reason) p.true_owner = OWNER[p.true_reason];
}

// ---- at-risk triage for open POs: trigger + recommended action
for (const p of pos) {
  if (p.stage === "GRN done") continue;
  const dd = p.appointment ? diff(p.appointment, ASOF) : diff(add(p.raised, 5), ASOF);
  p.days = p.appointment ? diff(p.appointment, ASOF) : null;
  p.risk = []; p.triage = [];
  const T = (trigger, action, detail) => { p.risk.push(detail); p.triage.push({ trigger, action, detail }); };
  if (!p.appointment) T("Appointment slot unconfirmed", "Escalate buyer slot", `No appointment booked, due in ~${Math.max(dd, 0)}d`);
  if (p.stage === "Dispatched" && p.appointment && dd <= 2) T("SLA lead-time breach", "Expedite dispatch", `Still only dispatched, slot in ${dd}d`);
  if (p.stage === "In transit" && p.appointment && dd <= 0) T("SLA lead-time breach", "Call carrier and rebook slot with buyer", "Slot is today/passed, still in transit");
  if (p.dispatched < p.ordered * 0.95) {
    const nr = NEAR[p.buyer_dc];
    T("WH stock allocation short", nr && nr !== p.warehouse ? `Reallocate from ${nr} WH` : "Split-ship balance / top up from factory batch", `Short dispatch: ${Math.round((p.dispatched / p.ordered) * 100)}% of PO`);
  }
}

// ---- tag losses (AI when a remark exists, rule-based fallback when blank)
const lossy = pos.filter((p) => p.stage === "GRN done" && p.accepted < p.ordered);
const KW = [["short_supply", /short supply|stock|partial|kam tha|out of stock|production/i], ["missed_slot", /slot|late|appointment|traffic|next day/i], ["transit_damage", /damage|crush|wet|phat/i], ["short_shelf_life", /shelf|expiry|near expiry/i], ["price_mismatch", /price|rate|mrp|invoice/i], ["buyer_refusal", /capacity|full|no space|cancel|extra qty|refus/i]];
const kwTag = (t) => (KW.find(([, re]) => re.test(t)) || ["short_supply"])[0];
const fallbackTag = (p) => (p.grn_date > p.appointment ? "missed_slot" : p.dispatched < p.ordered ? "short_supply" : "unclassified");
let method = "keyword fallback";
const tags = {};
const withRemark = lossy.filter((p) => p.remark);
if (process.env.GEMINI_API_KEY) {
  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = `Classify each B2B delivery remark into exactly one reason from ${JSON.stringify(REASONS)}. Remarks may be Hinglish. Return JSON array [{"id","reason"}].\n` + JSON.stringify(withRemark.map((p) => ({ id: p.id, remark: p.remark })));
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
    const j = await r.json();
    for (const x of JSON.parse(j.candidates[0].content.parts[0].text)) if (REASONS.includes(x.reason)) tags[x.id] = x.reason;
    method = model;
  } catch (e) { console.warn("Gemini failed, using keyword fallback:", e.message); }
}
let ok = 0;
for (const p of lossy) {
  p.tag_method = p.remark ? "AI" : "fallback rule";
  p.tag_reason = p.remark ? tags[p.id] || kwTag(p.remark) : fallbackTag(p);
  p.tag_owner = OWNER[p.tag_reason];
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
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const weeks = agg("week");

// ---- exact rupee reconciliation (all integers): fail the build if anything does not tie out
const lost = pos.reduce((s, p) => s + (p.stage === "GRN done" ? p.ordered - p.accepted : 0), 0);
const raised = pos.reduce((s, p) => s + p.ordered, 0), accepted = pos.reduce((s, p) => s + p.accepted, 0), pending = pos.reduce((s, p) => s + p.pending, 0);
const rec = { raised, accepted, pending, lost, reasons: sum(byReason), owners: sum(byOwner), weeks: sum(Object.fromEntries(weeks.map((w) => [w.key, w.lost]))) };
if (raised !== accepted + pending + lost || rec.reasons !== lost || rec.owners !== lost || rec.weeks !== lost) throw new Error("Reconciliation failed: " + JSON.stringify(rec));

const atRisk = pos.filter((p) => p.risk?.length);
const out = { asof: ASOF, synthetic: true, taggerMethod: method, accuracy: { correct: ok, total: lossy.length, pct: Math.round((ok / lossy.length) * 100), fallbackUsed: lossy.length - withRemark.length }, stages: STAGES, weeks, channels: agg("channel"), warehouses: agg("warehouse"), byReason, byOwner, reasons: OWNER, reconcile: rec, atRisk: atRisk.length, pos };
writeFileSync(new URL("./data.json", import.meta.url), JSON.stringify(out));

// ---- refresh static summary for crawlers / non-JS readers + summary.md
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const rows = (a) => a.map((w) => `<li>${w.key}: raised ${inr(w.raised)}, accepted ${inr(w.accepted)}, pending ${inr(w.pending)}, lost ${inr(w.lost)}</li>`).join("");
const rs = Object.entries(byReason).sort((a, b) => b[1] - a[1]);
const stuck = STAGES.slice(0, 5).map((n, k) => `${n}: ${pos.filter((p) => p.done - 1 === k && p.done < 6).length} open POs`).join("; ");
const block = `<!--static-summary--><section id="static-summary"><h2>Summary (synthetic data, as of ${ASOF})</h2><p>Total raised ${inr(raised)}; accepted ${inr(accepted)}; pending ${inr(pending)}; lost ${inr(lost)} (reason buckets and owner buckets each sum to exactly ${inr(lost)}). ${atRisk.length} open purchase orders are flagged at risk. AI loss-tag accuracy: ${out.accuracy.pct}% (${ok}/${lossy.length}).</p><h3>Open POs by current handoff</h3><p>${stuck}</p><h3>By week</h3><ul>${rows(weeks)}</ul><h3>By channel</h3><ul>${rows(out.channels)}</ul><h3>By warehouse</h3><ul>${rows(out.warehouses)}</ul><h3>Lost value by reason</h3><ul>${rs.map(([k, v]) => `<li>${k.replace(/_/g, " ")} (owner: ${OWNER[k]}): ${inr(v)}</li>`).join("")}</ul><h3>At-risk POs</h3><ul>${atRisk.map((p) => `<li>${p.id} ${p.channel}, ${p.days === null ? "no slot" : p.days + "d to slot"}: ${p.triage.map((t) => t.trigger + " -> " + t.action).join("; ")}</li>`).join("")}</ul></section><!--/static-summary-->`;
const f = new URL("./index.html", import.meta.url);
writeFileSync(f, readFileSync(f, "utf8").replace(/<!--static-summary-->[\s\S]*<!--\/static-summary-->/, () => block));
const tbl = (t, a) => `\n### ${t}\n| ${t} | Raised | Accepted | Pending | Lost |\n|---|---|---|---|---|\n` + a.map((w) => `| ${w.key} | ${inr(w.raised)} | ${inr(w.accepted)} | ${inr(w.pending)} | ${inr(w.lost)} |`).join("\n") + "\n";
writeFileSync(new URL("./summary.md", import.meta.url), `# SuperYou Order Visibility & Lost-Value Tracker - prototype summary\n\nSynthetic data (Mesa AI Lab problem statement prototype), as of ${ASOF}. Live demo: https://superyou-tracker.vercel.app\n\n**Totals:** raised ${inr(raised)}, accepted ${inr(accepted)}, pending ${inr(pending)}, lost ${inr(lost)} (${((lost / (accepted + lost)) * 100).toFixed(1)}% of settled). Reason and owner buckets each reconcile to exactly ${inr(lost)}. ${atRisk.length} open POs at risk. AI loss-tag accuracy ${out.accuracy.pct}% (${ok}/${lossy.length}).\n\n**Handoffs tracked:** ${STAGES.join(" > ")}. Open POs by current handoff: ${stuck}.\n` + tbl("Week", weeks) + tbl("Channel", out.channels) + tbl("Warehouse", out.warehouses) + `\n### Lost value by reason (AI-tagged)\n${rs.map(([k, v]) => `- ${k.replace(/_/g, " ")} (owner: ${OWNER[k]}): ${inr(v)}`).join("\n")}\n\n### At-risk open POs\n${atRisk.map((p) => `- ${p.id} (${p.channel}, slot ${p.appointment || "none"}, ${inr(p.ordered)}): ${p.triage.map((t) => `${t.trigger} -> ${t.action}`).join("; ")}`).join("\n")}\n`);

console.log(`POs ${pos.length} | raised ${raised} accepted ${accepted} pending ${pending} lost ${lost} | reasons ${rec.reasons} owners ${rec.owners} weeks ${rec.weeks} | at-risk ${atRisk.length} | tagger ${method} acc ${ok}/${lossy.length} | missing-scan POs ${pos.filter((p) => p.missing.length).length}`);
