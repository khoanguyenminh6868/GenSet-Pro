// node catcheck.mjs <wt> <id> <textdir> : mã kiểm riêng cho bảng catalog-text (n ≥ 5001 của URL trong _index.tsv)
// (1) mọi dòng rows là MỘT dòng nguyên văn của chữ PDF (hoặc nửa dòng của bảng đôi); (2) mọi giá trị của mọi bản ghi
// bảng đó nằm đúng ô của cột có nhãn hợp (model ↔ cột đầu, động cơ ↔ "Engine", đầu phát ↔ "Alternator", kVA standby ↔
// "Standby", prime ↔ "Prime", kW ↔ cột KW của mức đó, dims / weight ↔ cột kích thước / KG), và có trong chữ PDF.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id, dir] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const idx = fs.readFileSync(path.join(dir, "_index.tsv"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
const urls = new Map(idx.map((r) => [r[0], r[6]]));
const ns = new Map(S.sources.filter((s) => s.n >= 5001 && urls.has(s.url)).map((s) => [s.n, urls.get(s.url)]));
const raw = new Map([...ns].map(([n, f]) => [n, fs.readFileSync(path.join(dir, f + ".txt"), "utf8")]));
const cells = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());
let rowsBad = 0, vals = 0, bad = [];
for (const t of S.specTables.filter((t) => ns.has(t.n))) {
  const lines = raw.get(t.n).split("\n").map((l) => l.trim());
  const set = new Set(lines);
  const halves = new Set(lines.flatMap((l) => { const c = cells(l); const h = c.length / 2; return Number.isInteger(h) ? [c.slice(0, h).join("|"), c.slice(h).join("|")] : []; }));
  for (const r of t.rows) if (!set.has(r.trim()) && !halves.has(cells(r).join("|"))) { rowsBad++; console.log("dòng không có trong chữ PDF:", t.n, r); }
}
const recs = C.fromSupplier(S).filter((o) => ns.has(o.n));
const LBL = { genset: /model/i, engine: /engine/i, alternator: /alternator/i, standby: /standby/i, prime: /prime/i, dims: /dimension|L\*W\*H/i, weight: /KG|weight/i };
for (const o of recs) {
  const t = S.specTables[o.table], titles = cells(t.header[0]), c = cells(o.line);
  if (titles.length !== c.length) { bad.push(`${o.n} ${o.genset}: số ô dòng ${c.length} ≠ tiêu đề ${titles.length}`); continue; }
  const at = (v, lbl, extra) => { vals++; const js = c.map((x, i) => (x === String(v) || (NUMEQ(x, v)) ? i : -1)).filter((i) => i >= 0 && lbl.test(titles[i]) && (!extra || extra.test(titles[i]))); if (!js.length) bad.push(`${o.n} ${o.genset} ${o.kind}: "${v}" không ở cột ${lbl}${extra ? " " + extra : ""}`); };
  const NUMEQ = (x, v) => /^\d+(\.\d+)?$/.test(x) && typeof v === "number" && +x === v;
  at(o.genset, LBL.genset);
  at(o.model, o.kind === "engine" ? LBL.engine : LBL.alternator);
  for (const [rt, p] of Object.entries(o.power || {})) for (const u of ["kVA", "kW"]) if (p[u] != null) at(p[u], LBL[rt], new RegExp(u === "kVA" ? "kva" : "kw(?!a)", "i"));
  for (const s of o.specs || []) { if (!LBL[s.key]) { bad.push(`${o.n} ${o.genset}: khoá lạ ${s.key}=${s.value}`); continue; } at(s.value, LBL[s.key]); }
  if (!o.freq || !t.title.includes(`(${o.freq}Hz)`)) bad.push(`${o.n} ${o.genset}: tần số ${o.freq} ≠ tiêu đề ${t.title}`);
}
console.log(`${id}: ${recs.length} bản ghi, ${vals} giá trị so nhãn/cột; dòng không có trong chữ ${rowsBad}; sai ${bad.length}`);
for (const b of bad.slice(0, 30)) console.log("  ", b);
