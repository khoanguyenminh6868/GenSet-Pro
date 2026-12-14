import fs from "node:fs";
const [A, B, AB] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A)), b = JSON.parse(fs.readFileSync(B)), ab = JSON.parse(fs.readFileSync(AB)); const ch = new Set(ab.changedIds);
let n = 0, req = 0, reqCh = 0, sumA = 0, sumB = 0, down = [], up = [], sameTop = 0, topDiffA = 0, mismatch = 0;
for (const k of Object.keys(a)) {
  const x = a[k], y = b[k]; n++;
  if (!y) { mismatch++; continue; }
  if (ch.has(k)) { sumA += x.met; sumB += y.met; if (y.met < x.met) down.push([k, x.met, y.met]); if (y.met > x.met) up.push([k, x.met, y.met]); if (x.req) reqCh++; }
  if (x.req) req++;
}
console.log(JSON.stringify({ lượtĐã_chạy: n, vắng_ở_B: mismatch, cóĐòiNén: req, đổiVàĐòiNén: reqCh, đạtNén_trênLượtĐổi: [sumA, sumB], lượtGiảm: down, lượtTăng: up }));
// đối chiếu với gop-a/gop-b: top giống?
