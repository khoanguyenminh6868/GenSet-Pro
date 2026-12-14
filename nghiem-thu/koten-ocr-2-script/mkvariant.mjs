// node mkvariant.mjs <cn gốc> <cn ra> <bidhist> <bidhist ra> <mode> — thử nhân quả top 30 (không commit): chép cn, ở koten bỏ ô
// (mode "disp": dung tích; "all": cả 3 ô) của 4 dòng N4105ZDS (KR50D5 / KR60D5 n4009, KR63D6 / KR70D6 n4010); bidhist chỉ giữ 2 gói.
import fs from "node:fs";
import path from "node:path";
const [, , cn, out, bh, bhOut, mode] = process.argv;
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(cn)) fs.copyFileSync(path.join(cn, f), path.join(out, f));
const F = path.join(out, "koten-power.json"), S = JSON.parse(fs.readFileSync(F, "utf8"));
let n = 0;
for (const t of S.specTables) if (t.n === 4009 || t.n === 4010) t.rows = t.rows.map((r) => {
  if (!/\| N4105ZDS \|/.test(r) || r.split("|").length !== 12) return r;
  const c = r.split("|"); n++;
  if (mode === "all") { c[8] = " "; c[9] = " "; c[10] = " "; } else c[9] = " ";
  return c.join("|");
});
fs.writeFileSync(F, JSON.stringify(S, null, 2) + "\n");
const B = JSON.parse(fs.readFileSync(bh, "utf8"));
const docs = Array.isArray(B.docs) ? B.docs : Object.values(B.docs);
const keep = docs.filter((d) => /IB2300083611|IB2400595350/.test(JSON.stringify(d)));
fs.writeFileSync(bhOut, JSON.stringify({ ...B, docs: Array.isArray(B.docs) ? keep : Object.fromEntries(Object.entries(B.docs).filter(([, d]) => keep.includes(d))) }));
console.log("dòng sửa", n, "gói giữ", keep.length);
