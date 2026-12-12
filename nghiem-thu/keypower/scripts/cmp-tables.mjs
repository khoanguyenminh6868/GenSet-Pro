import fs from "node:fs"; import path from "node:path";
import * as O from "./old-crawl.mjs";
import * as N from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
const R = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/sources"; let files = 0; const per = {};
for (const id of fs.readdirSync(R)) { const d = path.join(R, id); if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) { if (!f.endsWith(".md")) continue; files++;
    const t = fs.readFileSync(path.join(d, f), "utf8"), a = O.tablesOf(t), b = N.tablesOf(t);
    if (JSON.stringify(a) !== JSON.stringify(b)) { (per[id] ||= []).push(`${f}:${a.reduce((x, y) => x + y.rows.length, 0)}→${b.reduce((x, y) => x + y.rows.length, 0)}`); } } }
console.log("tệp", files); for (const [k, v] of Object.entries(per)) console.log(k, v.length, v.slice(0, 12).join(" "));
// tên bảng kiểu lặp ở NCC khác
for (const f of fs.readdirSync(R + "/../cn")) { const r = JSON.parse(fs.readFileSync(R + "/../cn/" + f)); const k = (r.specTables || []).filter((t) => / Manufacturer,.* supplier$/i.test(t.title)); if (k.length) console.log("title", r.id, k.length, k[0].title); }
