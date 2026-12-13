// node check.mjs <worktree> <id> — mã kiểm riêng (không dùng SHEET_PICK): mọi dòng rows của bảng tờ có trong chữ tờ đã lưu
// (sources/<id>/<n>.md), mọi giá trị (specs, encSpecs, công suất, model động cơ / đầu phát, tổ máy) của mọi bản ghi tờ có
// nguyên văn trong chữ của ĐÚNG tờ đó (so sau khi bỏ khoảng trắng). In số thiếu + ví dụ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const isSheet = (n) => (n >= 1001 && n <= 1999) || (n >= 20001 && n <= 29999);
const sq = (x) => String(x).replace(/\s+/g, "");
const text = new Map();
for (const t of S.specTables.filter((t) => isSheet(t.n))) text.set(t.n, fs.readFileSync(path.join(wt, "suppliers", "sources", id, `${t.n}.md`), "utf8"));
let joined = 0, rowsMiss = 0, vals = 0, miss = [];
for (const t of S.specTables.filter((t) => isSheet(t.n))) {
  const lines = new Set(text.get(t.n).split("\n").map((l) => l.trim()));
  for (const r of t.rows) if (!lines.has(r.trim())) { rowsMiss++; if (rowsMiss < 5) console.log("dòng thiếu", t.n, r); }
}
const recs = C.fromSupplier(S).filter((o) => isSheet(+o.n));
const num = (x) => String(+x);
for (const o of recs) {
  const T = sq(text.get(+o.n));
  const TJ = T.replace(/\|/g, ""); const has = (v, j) => { vals++; if (!T.includes(sq(v)) && !(j && TJ.includes(sq(v)) && (joined++, true))) miss.push(`${o.n} ${o.genset} ${o.kind}: ${v}`); };
  has(o.model, true);
  if (o.genset) has(String(o.genset));
  for (const sp of [...(o.specs || []), ...(o.encSpecs || [])]) has(sp.value);
  for (const p of Object.values(o.power || {})) for (const k of ["kW", "kVA"]) if (p[k] != null) {
    vals++;
    const re = new RegExp(`(^|[^\\d.])${num(p[k]).replace(".", "\\.")}(\\.0+)?(?![\\d])`);
    if (!re.test(text.get(+o.n))) miss.push(`${o.n} ${o.genset} power ${k} ${p[k]}`);
  }
}
const tables = S.specTables.filter((t) => isSheet(t.n)).length;
console.log(`${id}: ${tables} tờ, ${recs.length} bản ghi tờ, ${vals} giá trị so; dòng thiếu ${rowsMiss}; giá trị thiếu ${miss.length}; model động cơ ghép hai ô kề nhau ${joined}`);
for (const m of miss.slice(0, 20)) console.log("  thiếu:", m);
