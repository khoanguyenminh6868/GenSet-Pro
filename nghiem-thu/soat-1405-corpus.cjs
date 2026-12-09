// Soát #1405: so bcdgReasonEx cũ ↔ mới trên MỌI tệp .txt trong một thư mục (chữ BCĐG đã lưu trên máy bot).
// node soat-1405-corpus.cjs <kit cũ (origin/main)\bot\genbid-hsmt> <kit mới (PR)\bot\genbid-hsmt> <thư mục chữ>
const fs = require("fs"), path = require("path");
const [oldKit, newKit, dir] = process.argv.slice(2);
const O = require(path.join(path.resolve(oldKit), "bcdg-reason.js")), N = require(path.join(path.resolve(newKit), "bcdg-reason.js"));
const run = (M, t) => { try { return JSON.stringify(M.bcdgReasonEx(t)); } catch (e) { return "LỖI " + (e.message || e); } };
let n = 0, d = 0;
for (const f of fs.readdirSync(dir).filter((x) => /\.txt$/i.test(x)).sort()) {
  const t = fs.readFileSync(path.join(dir, f), "utf8"); n++;
  const a = run(O, t), b = run(N, t);
  if (a !== b) { d++; console.log(`--- ${f}\n  cũ: ${a.slice(0, 400)}\n  mới: ${b.slice(0, 400)}`); }
}
console.log(`${n} tệp, khác ${d}`);
