import fs from "node:fs";
import { loadSide } from "./wt-base/suppliers/spec-diff.mjs";
const [pa, pb, id, outp] = process.argv.slice(2);
const A = loadSide(pa), B = loadSide(pb);
const ra = A.C.fromSupplier(A.S.find((x) => x.id === id)), rb = B.C.fromSupplier(B.S.find((x) => x.id === id));
const nv = (v) => String(v).toLowerCase().replace(/[×x*]/g, "x").replace(/\s*(mm|kg|l|rpm|v|a)\b/g, "").replace(/\s+/g, "");
const sp = (r) => [...(r.specs || []), ...(r.encSpecs || [])];
const byN = (rs) => { const m = new Map(); for (const r of rs) (m.get(r.n) || m.set(r.n, []).get(r.n)).push(r); return m; };
const only = new Set(rb.filter((r) => /^Datasheet: (FDK-|WT-)/.test(r.title || "")).map((r) => r.n)); const ma = byN(ra.filter((r) => only.has(r.n))), mb = byN(rb.filter((r) => only.has(r.n)));
console.log("n của tờ PR:", only.size, "trong đó có ở main:", [...only].filter((n) => ra.some((r) => r.n === n)).length); const out = []; const sum = {}; const bump = (k) => (sum[k] = (sum[k] || 0) + 1);
for (const [n, xa] of [...ma].sort((a, b) => a[0] - b[0])) {
  const xb = mb.get(n); if (!xb) { bump("n biến mất"); continue; }
  const vals = new Map(); for (const q of xb) for (const s of sp(q)) { const k = s.key; (vals.get(k) || vals.set(k, new Set()).get(k)).add(nv(s.value)); }
  const seen = new Set();
  for (const r of xa) for (const s of sp(r)) {
    const k = s.key + "|" + nv(s.value); const kk = n + "|" + k; if (seen.has(kk)) continue; seen.add(kk);
    if (!(vals.get(s.key) || new Set()).has(nv(s.value))) { bump("GIÁ TRỊ CŨ KHÔNG CÒN Ở BẢN GHI NÀO CỦA TỜ: " + s.key); out.push([n, r.kind, r.model, s.key, s.label, s.value, [...(vals.get(s.key) || [])].join(" / ")].join("\t")); }
  }
  // công suất / makes / tần số: cũ ↔ mới theo kind + model
  const gm = new Map(xb.map((q) => [q.kind + "|" + A.C.keyOf(q.model), q]));
  for (const r of xa) { const q = gm.get(r.kind + "|" + A.C.keyOf(r.model)); if (!q) { bump("bản ghi cũ " + r.kind + " mất (thông số xem ở trên)"); continue; }
    const pa_ = r.power || {}, pb_ = q.power || {};
    for (const role of new Set([...Object.keys(pa_), ...Object.keys(pb_)])) { const a = JSON.stringify(pa_[role] && { kW: pa_[role].kW, kVA: pa_[role].kVA }), b = JSON.stringify(pb_[role] && { kW: pb_[role].kW, kVA: pb_[role].kVA }); if (a !== b) { bump("công suất " + role + ": " + (pa_[role] ? "có" : "không") + " → " + (pb_[role] ? "có" : "không") + (pa_[role] && pb_[role] ? " (số khác)" : "")); out.push([n, r.kind, r.model, "power." + role, "", a, b].join("\t")); } }
    if (r.freq !== q.freq) { bump("tần số " + r.freq + " → " + q.freq); out.push([n, r.kind, r.model, "freq", "", r.freq, q.freq].join("\t")); }
    const ma_ = (r.makes || []).map((m) => m.name).join(","), mb_ = (q.makes || []).map((m) => m.name).join(","); if (ma_ !== mb_) { bump("hãng " + ma_ + " → " + mb_); out.push([n, r.kind, r.model, "makes", "", ma_, mb_].join("\t")); }
    if ((r.other || "") !== (q.other || "")) { bump("other (mã bạn đồng hành): " + (r.other ? "có" : "không") + " → " + (q.other ? "có" : "không") + (r.other && q.other ? (r.other.endsWith(q.other) || q.other.endsWith(r.other) ? " (cùng mã, bỏ/thêm hãng)" : " KHÁC MÃ") : "")); if (r.other && q.other && !(r.other.endsWith(q.other) || q.other.endsWith(r.other))) out.push([n, r.kind, r.model, "other", "", r.other, q.other].join("\t")); }
  }
}
fs.writeFileSync(outp, "n\tkind\tmodel\tkhoá\tnhãn\tgiá_trị_cũ\tcòn_lại_ở_mới\n" + out.join("\n"));
for (const [k, v] of Object.entries(sum).sort()) console.log(String(v).padStart(6), k);
