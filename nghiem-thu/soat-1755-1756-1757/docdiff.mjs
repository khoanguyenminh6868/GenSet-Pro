// So MỌI doc bản chuẩn main ↔ chuỗi (x6): doc nào có, mất, thêm; trường nào đổi; đổi có chỉ là thêm `word` ở khí thải không?
import fs from "node:fs";
import path from "node:path";
const [,, A, B, out] = process.argv;
const load = (d) => { const m = new Map(); for (const f of fs.readdirSync(d)) { const j = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); m.set(j.id ?? f, j); } return m; };
const a = load(A), b = load(B);
const strip = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === "word" ? undefined : x)));
let same = 0, only = [], onlyB = [], other = [], wordOnly = 0, byField = {};
for (const [id, x] of a) {
  const y = b.get(id);
  if (!y) { only.push(id); continue; }
  const jx = JSON.stringify(x), jy = JSON.stringify(y);
  if (jx === jy) { same++; continue; }
  // trường đổi
  const fx = x.fields || {}, fy = y.fields || {};
  const keys = new Set([...Object.keys(fx), ...Object.keys(fy)]);
  let onlyWord = true;
  for (const k of keys) {
    if (JSON.stringify(fx[k]) === JSON.stringify(fy[k])) continue;
    byField[k] = (byField[k] || 0) + 1;
    if (!(k === "emission" && JSON.stringify(strip(fx[k])) === JSON.stringify(strip(fy[k])))) onlyWord = false;
  }
  const restX = { ...x, fields: undefined, hash: undefined }, restY = { ...y, fields: undefined, hash: undefined };
  if (JSON.stringify(restX) !== JSON.stringify(restY)) onlyWord = false;
  if (onlyWord) wordOnly++; else other.push(id);
}
for (const id of b.keys()) if (!a.has(id)) onlyB.push(id);
const lines = [`doc main=${a.size} chuỗi=${b.size}; giống=${same}; chỉ thêm word ở emission=${wordOnly}; đổi khác=${other.length}; mất=${only.length}; thêm=${onlyB.length}`, `trường đổi: ${JSON.stringify(byField)}`, ...other.slice(0, 40).map((x) => "KHÁC " + x), ...only.slice(0, 20).map((x) => "MẤT " + x), ...onlyB.slice(0, 20).map((x) => "THÊM " + x)];
fs.writeFileSync(out, lines.join("\n")); console.log(lines.slice(0, 2).join("\n"));
