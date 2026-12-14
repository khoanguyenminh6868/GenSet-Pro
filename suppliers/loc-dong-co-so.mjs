// So bộ lọc tab Động cơ (web/loc-dong-co.js; loc-dong-co, Khoa 14/12/2026) trên MỌI động cơ của suppliers/cn.
//   node suppliers/loc-dong-co-so.mjs [--no-std] [--json <tệp>]
// Trang: khoá = keysOf(e.specs) rồi withStd(nhóm bản chuẩn như catGroups của index.html; bản chuẩn dựng tại chỗ bằng standardOf).
// Đối chiếu: bộ đọc viết RIÊNG ở đây (`indep`, không gọi GenbidLocDongCo) từ chữ nguồn + số bản chuẩn (`GenbidSpecStd.groupOf`).
// Với mỗi ô và MỌI giá trị (kể cả "chưa ghi"), tập model khớp `matches` phải bằng tập tính lại; in số model mỗi giá trị. 0 lệch → thoát 0.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js", "loc-dong-co.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm, S = globalThis.GenbidSpecStd, L = globalThis.GenbidLocDongCo;
const opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

const dir = path.join(ROOT, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
let t = Date.now();
const built = CAT.build(list);
console.log(`danh mục: ${built.engines.length} động cơ (${Date.now() - t} ms)`);
const std = new Map();
if (!process.argv.includes("--no-std")) {
  t = Date.now();
  const { standardOf } = await import("./spec-standard.mjs");
  for (const d of standardOf(list, { built })) if (d.part === "engine") std.set(d.key, d.fields);
  console.log(`bản chuẩn: ${std.size} doc động cơ (${Date.now() - t} ms)`);
}
// Nhóm như catGroups: nhóm bản chuẩn đã chuyển có số → { key, std, values } thay nhóm cũ; không có thì giữ nhóm cũ.
const groupsOf = (e) => {
  const f = std.get(e.key), out = (e.specs || []).slice();
  if (!f) return out;
  for (const [name, g] of Object.entries(S.GROUPS)) {
    if (g.part !== "engine" || g.add) continue;
    const c = S.groupOf(name, f, String);
    if (!c) continue;
    const ng = { key: g.catKey, std: c, values: c.values }, i = out.findIndex((x) => x.key === g.catKey);
    if (i >= 0) out[i] = ng; else out.push(ng);
  }
  return out;
};
t = Date.now();
const page = built.engines.map((e) => L.withStd(L.keysOf(e), groupsOf(e)));
console.log(`khoá trang: ${Date.now() - t} ms`);

// ---------- Bộ đọc riêng (không dùng loc-dong-co.js) ----------
const nf = (s) => String(s).normalize("NFKC");
const gov = (s) => { s = nf(s); const o = []; if (/\becu\b|\becm\b|\bems\s*\d?\b|common[\s-]*rail|unit[\s-]*pump|电控/i.test(s)) o.push("ecu"); else if (/electr|电子|电调/i.test(s)) o.push("elec"); if (/m?mechan|机械/i.test(s)) o.push("mech"); return o.length ? o : ["khac"]; };
const cool = (s) => { s = nf(s); if (/air\s*[-/]\s*water|water\s*[-/]\s*air|\bto\s+air\b|\bair\s+to\b/i.test(s)) return ["khac"]; const o = []; if (/water|liquid|radiator|wasser|水冷|循环水|冷却水/i.test(s)) o.push("water"); if (/air[\s-]*cool|风冷|luftgek/i.test(s)) o.push("air"); return o.length ? o : ["khac"]; };
const start = (s) => { s = nf(s); const o = [], a = /(?<![\d.])12\s*(v\b|vdc\b|volts?\b|\/\s*24\s*v)|dc\s*12\s*v/i.test(s), b = /(?<![\d.])24\s*(v\b|vdc\b|volts?\b)|dc\s*24\s*v|12\s*v?\s*\/\s*24\s*v/i.test(s);
  if (a) o.push("e12"); if (b) o.push("e24"); if (!a && !b && /electr|电|battery|starter|\bmotor\b|key\s*start/i.test(s)) o.push("e"); if (/air\s*start|pneumatic|气动|压缩空气/i.test(s)) o.push("air"); if (/recoil|manual|hand\s*start|手/i.test(s)) o.push("recoil"); return o.length ? o : ["khac"]; };
const speeds = (s) => [...nf(s).replace(/\d+\s*hz/gi, " ").replace(/\(.*?\)/g, " ").matchAll(/(?<![\d.,])\d{3,4}(?![\d.,])/g)].map((m) => Number(m[0])).filter((n) => n >= 300 && n <= 6000);
function indep(e) {
  const k = {}, add = (f, x) => { (k[f] ||= []); if (!k[f].includes(x)) k[f].push(x); };
  for (const g of e.specs || []) for (const v of g.values) {
    const s = String(v.value);
    if (g.key === "gov") gov(s).forEach((x) => add("gov", x));
    if (g.key === "cooling") cool(s).forEach((x) => add("cool", x));
    if (g.key === "start") start(s).forEach((x) => add("start", x));
    if (g.key === "compr") { const m = nf(s).match(/(\d+(?:\.\d+)?)\s*:\s*1\b/) || nf(s).match(/^\s*(\d+(?:\.\d+)?)\s*$/); if (m && +m[1] >= 4 && +m[1] <= 30) add("compr", +m[1]); else add("compr", "khac"); }
    if (g.key === "cyl") { const m = nf(s).replace(/\d{2,3}\s*°/g, " ").match(/\d{1,2}/); if (m && +m[0] >= 1) add("cyl", +m[0]); else add("cyl", "khac");
      if (/\bv\b|\dv\b|v\d|\bv-?type|\bvee\b|°\s*v|v型|-v\b/i.test(nf(s))) add("lay", "V"); else if (/\bl\b|\dl\b|l\d|\bl-|-l\b|in\s*-?\s*line|直列|vertical/i.test(nf(s))) add("lay", "L"); }
    if (g.key === "speed") { const ns = speeds(s); if (ns.length) ns.forEach((n) => add("speed", n)); else add("speed", "khac"); }
    if (g.key === "emission") { const r = SN.normalize({ key: "emission", label: v.label, value: v.value }); let any = false;
      if (r?.cond?.exempt) { add("emis", "exempt"); any = true; }
      for (const x of r?.enum || []) { add("emis", `${x.scale || (/tier|^t\s*\d/i.test(x.text) ? "?tier" : /stage/i.test(x.text) ? "?stage" : "?")}|${x.level}`); any = true; }
      if (!any) add("emis", "khac"); }
  }
  const f = std.get(e.key);
  if (f) for (const name of ["cyl", "compr", "speed"]) {
    const c = S.groupOf(name, f);
    if (!c) continue;
    k[name] = [...new Set(c.values.flatMap((v) => [v.n, ...(v.members || []).map((m) => m.n)]))];
    if (name === "cyl") { const ls = (c.layouts || []).map((l) => (l.value === "inline" ? "L" : "V")); if (ls.length) k.lay = ls; else delete k.lay; }
  }
  return k;
}
const mine = built.engines.map(indep);

// ---------- So ----------
const F0 = { comprFrom: "", comprTo: "", comprNone: "", cyl: "", lay: "", emis: "", gov: "", cool: "", start: "", speed: "" };
const bad = [], table = [];
for (const s of L.SEL) {
  const vals = new Set(["none"]);
  for (const k of [...page, ...mine]) for (const x of k[s] || []) vals.add(String(x));
  for (const v of vals) {
    const a = page.map((k, i) => (L.matches(k, { ...F0, [s]: v }) ? i : -1)).filter((i) => i >= 0);
    const b = mine.map((k, i) => (v === "none" ? !(k[s] || []).length : (k[s] || []).some((x) => String(x) === v)) ? i : -1).filter((i) => i >= 0);
    if (a.join() !== b.join()) bad.push({ field: s, value: v, page: a.length, indep: b.length, only: [...a.filter((i) => !b.includes(i)), ...b.filter((i) => !a.includes(i))].slice(0, 5).map((i) => built.engines[i].key) });
    table.push({ field: s, value: v, label: L.labelOf(s, v === "none" ? "none" : isNaN(v) ? v : Number(v)), models: a.length });
  }
}
// Tỉ số nén: mọi khoảng [a, a + 1] và [a, a + 2] theo bước 0,5 trên 4–30, cả "chưa ghi".
const comprOf = (k) => (k.compr || []).filter((n) => typeof n === "number");
for (let lo = 4; lo <= 30; lo += 0.5) for (const w of [1, 2]) {
  const hi = lo + w, f = { ...F0, comprFrom: String(lo), comprTo: String(hi) };
  const a = page.map((k, i) => (L.matches(k, f) ? i : -1)).filter((i) => i >= 0);
  const b = mine.map((k, i) => (comprOf(k).some((n) => n >= lo && n <= hi) ? i : -1)).filter((i) => i >= 0);
  if (a.join() !== b.join()) bad.push({ field: "compr", value: `${lo}-${hi}`, page: a.length, indep: b.length });
}
{
  const a = page.map((k, i) => (L.matches(k, { ...F0, comprNone: "1" }) ? i : -1)).filter((i) => i >= 0);
  const b = mine.map((k, i) => (!(k.compr || []).length ? i : -1)).filter((i) => i >= 0);
  if (a.join() !== b.join()) bad.push({ field: "compr", value: "none", page: a.length, indep: b.length });
  table.push({ field: "compr", value: "none", label: "Chưa ghi", models: a.length });
  table.push({ field: "compr", value: "có số", label: "Có số", models: page.filter((k) => comprOf(k).length).length });
}
// Theo bản chuẩn / theo chữ nguồn: số model mỗi trường nhóm bản chuẩn thay đường cũ.
const viaStd = Object.fromEntries(["cyl", "compr", "speed"].map((n) => [n, built.engines.filter((e) => std.get(e.key) && S.groupOf(n, std.get(e.key))).length]));
console.log(`model theo bản chuẩn: xi lanh ${viaStd.cyl}, tỉ số nén ${viaStd.compr}, tốc độ ${viaStd.speed}`);
for (const r of table) console.log(`${r.field}\t${r.label}\t${r.models}`);
if (opt("--json")) fs.writeFileSync(opt("--json"), JSON.stringify({ engines: built.engines.length, std: std.size, viaStd, table, bad }, null, 1));
console.log(bad.length ? `LỆCH ${bad.length}:\n` + bad.map((b) => JSON.stringify(b)).join("\n") : "0 lệch");
process.exit(bad.length ? 1 : 0);
