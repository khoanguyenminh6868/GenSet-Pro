// So bản ghi westinpower cũ (main) ↔ mới (PR) theo n + loại, từng spec. node soat-1628-cu-moi.mjs <main> <pr> <out.tsv>
import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const [a, b, out] = process.argv.slice(2);
const load = (d) => { const s = loadSide(d); const ws = s.S.find((x) => x.id === "westinpower"); return { ws, recs: s.C.fromSupplier(ws) }; };
const A = load(a), B = load(b);
const newSheets = new Set(B.ws.specTables.filter((t) => String((t.rows || [])[0] || "").trim() === "Excellent Power Solution").map((t) => t.n));
const idx = (recs) => { const m = new Map(); for (const r of recs) if (newSheets.has(r.n)) m.set(r.n + "|" + r.kind, r); return m; };
const ia = idx(A.recs), ib = idx(B.recs);
const sp = (r) => { const m = new Map(); for (const s of [...(r.specs || []), ...(r.encSpecs || [])]) m.set((s.build || "") + "|" + s.key, s); return m; };
const rows = []; const cnt = {};
const bump = (k) => (cnt[k] = (cnt[k] || 0) + 1);
for (const [k, ra] of ia) {
  const rb = ib.get(k); const [n, kind] = k.split("|");
  if (!rb) { rows.push([n, kind, ra.genset, "BẢN GHI MẤT", "", "", ""].join("\t")); bump("bản ghi mất"); continue; }
  for (const f of ["model", "genset", "freq", "other"]) if (JSON.stringify(ra[f]) !== JSON.stringify(rb[f])) { rows.push([n, kind, ra.genset, "trường " + f, f, JSON.stringify(ra[f]), JSON.stringify(rb[f])].join("\t")); bump("trường " + f + " đổi"); }
  for (const f of ["standby", "prime"]) if (JSON.stringify(ra.power?.[f]) !== JSON.stringify(rb.power?.[f])) { rows.push([n, kind, ra.genset, "công suất " + f, f, JSON.stringify(ra.power?.[f]), JSON.stringify(rb.power?.[f])].join("\t")); bump("công suất " + f + " đổi"); }
  const sa = sp(ra), sb = sp(rb);
  for (const [kk, x] of sa) {
    const y = sb.get(kk);
    if (!y) { rows.push([n, kind, ra.genset, "spec MẤT", kk, `${x.label} = ${x.value}${x.unitCell ? " [" + x.unitCell + "]" : ""}`, ""].join("\t")); bump("spec mất " + kk.split("|")[1]); }
    else if (x.value !== y.value || (x.unitCell || "") !== (y.unitCell || "") || x.label !== y.label) { rows.push([n, kind, ra.genset, "spec ĐỔI", kk, `${x.label} = ${x.value}${x.unitCell ? " [" + x.unitCell + "]" : ""}`, `${y.label} = ${y.value}${y.unitCell ? " [" + y.unitCell + "]" : ""}`].join("\t")); bump("spec đổi " + kk.split("|")[1]); }
    else bump("spec giữ");
  }
  for (const [kk, y] of sb) if (!sa.has(kk)) { rows.push([n, kind, ra.genset, "spec THÊM", kk, "", `${y.label} = ${y.value}${y.unitCell ? " [" + y.unitCell + "]" : ""}`].join("\t")); bump("spec thêm " + kk.split("|")[1]); }
}
for (const [k, rb] of ib) if (!ia.has(k)) { rows.push([k.split("|")[0], k.split("|")[1], rb.genset, "BẢN GHI MỚI", "", "", ""].join("\t")); bump("bản ghi mới"); }
fs.writeFileSync(out, "n\tloại\ttổ máy\tkiểu\tkhoá\tcũ\tmới\n" + rows.join("\n") + "\n");
console.log("sheets", newSheets.size, "cũ", ia.size, "mới", ib.size); console.log(cnt);
