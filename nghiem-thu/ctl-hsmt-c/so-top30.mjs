// So hai tệp kết quả do-gop.mjs (gốc ↔ nhánh): số lượt, lượt lỗi, và mọi lượt có `top` (top 30) hoặc trường khác đổi.
//   node so-top30.mjs base.json pr.json
import fs from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
const ent = (x) => (Array.isArray(x) ? x.map((r) => [r.id, r]) : Object.entries(x));
const A = new Map(ent(a)), B = new Map(ent(b));
const keys = new Set([...A.keys(), ...B.keys()]);
let top = 0, other = 0, miss = 0;
const fields = new Map();
for (const k of keys) {
  const x = A.get(k), y = B.get(k);
  if (!x || !y) { miss++; console.log("thiếu", k, !!x, !!y); continue; }
  const vx = x.v ?? x, vy = y.v ?? y;
  if (JSON.stringify(vx.top) !== JSON.stringify(vy.top)) { top++; console.log("top đổi", k); }
  for (const f of new Set([...Object.keys(vx || {}), ...Object.keys(vy || {})])) if (JSON.stringify(vx[f]) !== JSON.stringify(vy[f])) { fields.set(f, (fields.get(f) || 0) + 1); other++; }
}
console.log(JSON.stringify({ luot: keys.size, thieu: miss, topDoi: top, truongDoi: Object.fromEntries(fields), giongByte: JSON.stringify(a) === JSON.stringify(b) }));
