// Spec cũ ↔ mới KHÔNG theo thứ tự: mỗi spec cũ (khoá, số) có trong bản ghi mới (mọi build) không? node lk-cu-moi2.mjs <main> <pr> <out.tsv>
import fs from "node:fs"; import { loadSide } from "./spec-diff.mjs";
const [a, b, out] = process.argv.slice(2);
const load = (d) => { const s = loadSide(d); const ws = s.S.find((x) => x.id === "longkai-power"); return { ws, C: s.C, recs: s.C.fromSupplier(ws) }; };
const A = load(a), B = load(b);
const newSheets = new Set(B.ws.specTables.filter((t) => /^Datasheet: LG\d+[A-Z]+$/.test(t.title) && B.C.isSheetNo(t.n)).map((t) => t.n));
const idx = (recs) => { const m = new Map(); for (const r of recs) if (newSheets.has(r.n)) m.set(r.n + "|" + r.kind, r); return m; };
const ia = idx(A.recs), ib = idx(B.recs);
const all = (r) => [...(r.specs || []), ...(r.encSpecs || [])];
const nz = (v) => String(v).replace(/[^\d.*×x/:]/g, "").replace(/[×x]/g, "*");
const fmt = (s) => `${s.label} = ${s.value}${s.unitCell ? " [" + s.unitCell + "]" : ""}${s.build ? " {" + s.build + "}" : ""}`;
const rows = []; const cnt = {}; const bump = (k) => (cnt[k] = (cnt[k] || 0) + 1);
for (const [k, ra] of ia) {
  const rb = ib.get(k); const [n, kind] = k.split("|"); if (!rb) continue;
  const nb = [...all(rb), ...all(ib.get(n + '|' + (kind === 'engine' ? 'alternator' : 'engine')) || {})];
  for (const x of all(ra)) {
    const same = nb.filter((y) => y.key === x.key && nz(y.value) === nz(x.value));
    if (same.length) { bump("giữ (cùng khoá + số" + (same.some((y) => (y.build || "") === (x.build || "")) ? "" : ", khác build") + ")"); if (!same.some((y) => (y.build || "") === (x.build || ""))) rows.push([n, kind, ra.genset, "đổi build", x.key, fmt(x), same.map(fmt).join(" ; ")].join("\t")); continue; }
    const sameKey = nb.filter((y) => y.key === x.key);
    if (sameKey.length) { bump("ĐỔI SỐ " + x.key); rows.push([n, kind, ra.genset, "ĐỔI SỐ", x.key, fmt(x), sameKey.map(fmt).join(" ; ")].join("\t")); }
    else { bump("MẤT " + x.key); rows.push([n, kind, ra.genset, "MẤT", x.key, fmt(x), ""].join("\t")); }
  }
  const na = all(ra);
  for (const y of nb) if (!na.some((x) => x.key === y.key)) { bump("THÊM " + y.key); }
}
fs.writeFileSync(out, "n\tloại\ttổ máy\tkiểu\tkhoá\tcũ\tmới\n" + rows.join("\n") + "\n"); console.log(Object.fromEntries(Object.entries(cnt).sort()));
