// Daily digest via Resend. Manual trigger only, no cron. Env: RESEND_API_KEY, DIGEST_TO, optional CRON_SECRET, DIGEST_FROM
const d = require("../data.json");
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

module.exports = async (req, res) => {
  // Manual test only (no cron): call /api/digest?key=<CRON_SECRET>
  const key = new URL(req.url, "http://x").searchParams.get("key");
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) return res.status(401).end("unauthorized");
  if (!process.env.RESEND_API_KEY || !process.env.DIGEST_TO) return res.status(500).end("missing RESEND_API_KEY / DIGEST_TO");

  const s = d.weeks.reduce((a, w) => ({ r: a.r + w.raised, a: a.a + w.accepted, p: a.p + w.pending, l: a.l + w.lost }), { r: 0, a: 0, p: 0, l: 0 });
  const topReasons = Object.entries(d.byReason).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const risky = d.pos.filter((p) => p.risk?.length).sort((a, b) => (a.appointment || "9") > (b.appointment || "9") ? 1 : -1).slice(0, 8);
  const html = `<div style="font:14px system-ui;max-width:560px">
<h2>SuperYou daily order digest · ${d.asof}</h2>
<p><b>Raised</b> ${inr(s.r)} · <b>Accepted</b> ${inr(s.a)} · <b>Pending</b> ${inr(s.p)} · <b style="color:#c0392b">Lost</b> ${inr(s.l)} (${((s.l / (s.a + s.l)) * 100).toFixed(1)}% of settled)</p>
<h3>Top loss reasons</h3><ul>${topReasons.map(([k, v]) => `<li>${k.replaceAll("_", " ")} (${d.reasons[k]}): ${inr(v)}</li>`).join("")}</ul>
<h3>${d.atRisk} POs at risk — most urgent</h3><ul>${risky.map((p) => `<li><b>${p.id}</b> ${p.channel}, ${p.stage}, slot ${p.appointment || "none"} — ${p.risk.join("; ")}</li>`).join("")}</ul>
<p style="color:#888;font-size:12px">Synthetic prototype data.</p></div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.DIGEST_FROM || "SuperYou Tracker <onboarding@resend.dev>", to: process.env.DIGEST_TO.split(","), subject: `SuperYou digest: ${d.atRisk} at-risk POs, ${inr(s.l)} lost`, html }),
  });
  res.status(r.ok ? 200 : 502).end(await r.text());
};
