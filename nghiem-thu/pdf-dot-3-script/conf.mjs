// node conf.mjs <wt> <id> <title re> — ô nén / dung tích / xi lanh / nòng của bản ghi tờ mới so với MỌI NCC khác cùng khoá động cơ:
// "trai" = khác mọi số của NCC khác (có ít nhất một NCC khác ghi), "mot-nguon" = không NCC nào khác ghi.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, re] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const dir = path.join(wt, "suppliers", "cn");
const R = new RegExp(re);
const num = (k, v) => {
  const s = String(v).replace(",", ".");
  if (k === "bore") { const m = s.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i); return m ? `${+m[1]}x${+m[2]}` : null; }
  const m = s.match(/\d+(?:\.\d+)?/); if (!m) return null;
  let x = +m[0]; if (k === "disp" && x > 100) x = x / 1000; return k === "disp" ? x.toFixed(1) : String(x);
};
const KEYS = ["compr", "disp", "cyl", "bore"];
const others = new Map(); // key|engine → Map(value → Set(supplier))
let mine = [];
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const newN = s.id === id ? new Set(s.specTables.filter((t) => C.isSheetNo(+t.n) && R.test(t.title)).map((t) => t.n)) : new Set();
  for (const o of C.fromSupplier(s)) {
    if (o.kind !== "engine") continue;
    for (const sp of o.specs || []) {
      if (!KEYS.includes(sp.key)) continue;
      const v = num(sp.key, sp.value); if (v == null) continue;
      const k = `${sp.key}|${C.keyOf(o.model)}`;
      if (newN.has(+o.n)) { mine.push({ k, v, n: o.n, g: o.genset, m: o.model, raw: sp.value, key: sp.key }); continue; }
      if (s.id === id) continue; // the supplier's own other rows are not "other sources"
      if (!others.has(k)) others.set(k, new Map());
      const mm = others.get(k); if (!mm.has(v)) mm.set(v, new Set()); mm.get(v).add(s.id);
    }
  }
}
const out = [];
for (const x of mine) {
  const o = others.get(x.k);
  const kind = !o ? "mot-nguon" : o.has(x.v) ? "khop" : "trai";
  if (kind !== "khop") out.push([kind, x.key, x.n, x.g, x.m, x.raw, o ? [...o].map(([v, s]) => `${v}: ${[...s].join(" / ")}`).join("; ") : ""].join("\t"));
}
console.log(out.sort().join("\n"));
