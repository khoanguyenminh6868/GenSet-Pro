import fs from "node:fs";
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const a = J("wt-goc/suppliers/cn/keypower.json"), b = J("wt-n1644/suppliers/cn/keypower.json");
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const out = {};
for (const k of Object.keys(a)) if (!["sources", "specTables"].includes(k)) out["trường " + k + " giống"] = eq(a[k], b[k]);
for (const k of Object.keys(b)) if (!(k in a)) out["trường mới " + k] = true;
const isSheet = (n) => n >= 1001 && n <= 1999;
const srcA = a.sources, srcB = b.sources;
const oldSrcB = srcB.filter((s) => !(s.n >= 1390 && s.n <= 1490));
out["sources: số cũ"] = srcA.length; out["sources: số mới"] = srcB.length; out["sources: bản cũ == mới bỏ n1390-1490 (cả thứ tự)"] = eq(srcA, oldSrcB);
const tabA = a.specTables, tabB = b.specTables.filter((t) => !(t.n >= 1390 && t.n <= 1490));
out["specTables: số cũ"] = tabA.length; out["specTables: số mới"] = b.specTables.length; out["specTables: cũ == mới bỏ 1390-1490 (cả thứ tự)"] = eq(tabA, tabB);
const newT = b.specTables.filter((t) => t.n >= 1390 && t.n <= 1490); out["bảng mới"] = newT.length; out["bảng mới n liên tục 1390..1490"] = newT.map((t) => t.n).join() === Array.from({ length: 101 }, (_, i) => 1390 + i).join();
// vị trí chèn bảng mới
const idx = b.specTables.findIndex((t) => t.n >= 1390 && t.n <= 1490); out["chỉ số bảng mới đầu"] = idx; out["chỉ số bảng cũ đầu của n≥10001"] = a.specTables.findIndex((t) => t.n >= 10001);
// tệp nguồn md cũ
let md = 0, mdBad = 0; for (const s of srcA) { if (!s.file) continue; const pa = "wt-goc/suppliers/" + s.file, pb = "wt-n1644/suppliers/" + s.file; md++; if (!fs.existsSync(pb) || fs.readFileSync(pa, "utf8") !== fs.readFileSync(pb, "utf8")) mdBad++; }
out["tệp nguồn cũ so từng byte"] = md; out["  khác"] = mdBad;
console.log(JSON.stringify(out, null, 1));
