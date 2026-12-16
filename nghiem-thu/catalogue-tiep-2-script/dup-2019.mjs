// Dòng catalogue 2023 (n5009) ↔ tờ 2019 (n5001–5008, chỉ bảng 50 Hz): cùng model tổ máy + động cơ (chữ y hệt) → so mọi cột
// chung THEO SỐ (kích thước "×" / "*" so ba số). In TSV: model, động cơ, kết quả (trùng / khác số / chỉ 2023), ô khác.
// node dup-2019.mjs <cn>
import fs from "node:fs";
const S = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const cells = (r) => r.split("|").slice(1).map((x) => x.trim());
const colsOf = (t) => cells(t.header[0]);
const KEYS = { "Model": "model", "Model (Open Type)": "model", "Standby power kVA": "sKVA", "Standby power kW": "sKW", "Prime Power kVA": "pKVA", "Prime Power kW": "pKW",
  "Engine Model": "eng", "Fuel Cons. 100% (L/h)": "fuel", "Dimension (Open Type) L×W×H(mm)": "dimO", "Weight (Open Type) (kg)": "wO",
  "Dimension (Silent Canopy) L×W×H(mm)": "dimS", "Weight (Silent Canopy) (kg)": "wS", "Lube Capacity (L)": "oil" };
const recs = (pred) => S.specTables.filter(pred).flatMap((t) => t.rows.map((r) => {
  const o = { n: t.n, title: t.title }; colsOf(t).forEach((h, i) => { const k = KEYS[h] || (/^Alternator Model/.test(h) ? "alt" : null); if (k) o[k] = cells(r)[i]; }); return o;
}));
const r23 = recs((t) => t.n === 5009), r19 = recs((t) => t.n >= 5001 && t.n <= 5008 && /\(50Hz\)/.test(t.title));
const norm = (k, v) => (v == null ? null : /^dim/.test(k) ? v.split(/[×*xX]/).map(Number).join("x") : /^(s|p)K|fuel|^w|oil/.test(k) ? Number(v) : v);
const out = [];
for (const a of r23) {
  const m = r19.filter((b) => b.model === a.model && b.eng === a.eng);
  if (!m.length) { const same = r19.filter((b) => b.model === a.model); out.push([a.model, a.eng, same.length ? "chỉ 2023 (2019 cùng tên khác động cơ)" : "chỉ 2023", same.map((b) => `${b.eng} n${b.n}`).join(", ")].join("\t")); continue; }
  for (const b of m) {
    const diff = ["sKVA", "sKW", "pKVA", "pKW", "alt", "fuel", "dimO", "wO", "dimS", "wS", "oil"].filter((k) => norm(k, a[k]) !== norm(k, b[k])).map((k) => `${k}: 2019 n${b.n} "${b[k]}" ↔ 2023 "${a[k]}"`);
    out.push([a.model, a.eng, diff.length ? "khác số" : "trùng", diff.join("; ")].join("\t"));
  }
}
console.log(out.join("\n"));
