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
const cool = (s) => { s = nf(s).replace(/\b(?:air|water|oil)[\s-]*(?:to|[-/])[\s-]*(?:air|water)[\s-]*(?:charge[\s-]*)?(?:inter|after)[\s-]*cool\w*/gi, " "); if (/air\s*[-/]\s*water|water\s*[-/]\s*air|\bto\s+air\b|\bair\s+to\b/i.test(s)) return ["khac"]; const o = []; if (/water|liquid|radiator|wasser|水冷|循环水|冷却水/i.test(s)) o.push("water"); if (/air[\s-]*cool|风冷|luftgek/i.test(s)) o.push("air"); return o.length ? o : ["khac"]; };
const start = (s) => { s = nf(s); const o = [], a = /(?<![\d.])12\s*(v\b|vdc\b|volts?\b|\/\s*24\s*v)|dc\s*12\s*v/i.test(s), b = /(?<![\d.])24\s*(v\b|vdc\b|volts?\b)|dc\s*24\s*v|12\s*v?\s*\/\s*24\s*v/i.test(s);
  if (a) o.push("e12"); if (b) o.push("e24"); if (!a && !b && /electr|电|battery|starter|\bmotor\b|key\s*start/i.test(s.replace(/\b(?:air|pneumatic)[\s-]*(?:start(?:er|ing)?(?:[\s-]*motor)?|motor(?:[\s-]*start(?:er|ing)?)?)\b/gi, " "))) o.push("e"); if (/air[\s-]*(?:start|motor)|pneumatic|气动|压缩空气/i.test(s)) o.push("air"); if (/recoil|manual|hand\s*start|手/i.test(s)) o.push("recoil"); return o.length ? o : ["khac"]; };
// Nạp khí (Khoa 14/12/2026): viết lại riêng. Tăng áp = chữ turbo / 增压 / supercharg hoặc mã TA·TAA·LTA·TTA·TCA; kèm chữ làm mát khí nạp
// = turbo_aftercooled; tự nhiên = natural; nêu cả hai, chỉ ghi làm mát khí nạp, hay ô cắt cụt (đuôi and / & / with / dấu phẩy…) = khac.
const asp = (s) => {
  const r0 = nf(s), r = r0.replace(/\b(no|non)[\s-]*(inter|after)[\s-]*cool\w*/gi, " ").trim(), neg = r !== r0.trim();
  const code = /\b(LTA|TTA|TAA|TA|T\s*C\s*A)\b/.test(r), tb = code || /turbo|增压|super[\s-]*charg/i.test(r), na = /natur(?!al[\s-]*cool)|自然|\bNA\b|non[\s-]*turbo/i.test(r);
  if (tb === na) return ["khac"];
  if (na) return ["natural"];
  if (code || /(inter|after|iner)[\s-]*coo|charg\w*[\s-]*air[\s-]*cool|charge[\s-]*cool|air[\s-]*(to|-|\/)[\s-]*(air|water)|water[\s-]*(-|\/)[\s-]*air|\bA2[AW]\b|\bCAC\b|low[\s-]*temperat|中冷|后冷/i.test(r)) return ["turbo_aftercooled"];
  return !neg && /(\band|&|﹠|\bwith|,|，|、|\bair|\bcharge|\blow|\bto|-)\s*$/i.test(r) ? ["khac"] : ["turbo"];
};
const speeds = (s) => [...nf(s).replace(/\d+\s*hz/gi, " ").replace(/\(.*?\)/g, " ").matchAll(/(?<![\d.,])\d{3,4}(?![\d.,])/g)].map((m) => Number(m[0])).filter((n) => n >= 300 && n <= 6000);
// `any`: luật cũ (bản đầu #1668: mọi giá trị) để đếm model đổi kết quả; mặc định luật giá trị chính (điều phối 14/12/2026): xi lanh,
// tỉ số nén chỉ giá trị in đậm = values[0] + giá trị ngang số NCC (đường cũ), std.top (bản chuẩn); bố trí nhiều NCC nhất cả hai đường.
function indep(e, any = false) {
  const k = {}, add = (f, x) => { (k[f] ||= []); if (!k[f].includes(x)) k[f].push(x); };
  const main = (g) => (any || !["cyl", "compr"].includes(g.key) ? g.values : g.values.filter((v) => v.suppliers.length === g.values[0].suppliers.length));
  for (const g of e.specs || []) for (const v of main(g)) {
    const s = String(v.value);
    if (g.key === "gov") gov(s).forEach((x) => add("gov", x));
    if (g.key === "cooling") cool(s).forEach((x) => add("cool", x));
    if (g.key === "start") start(s).forEach((x) => add("start", x));
    if (g.key === "compr") { const m = nf(s).match(/(\d+(?:[.,]\d+)?)\s*:\s*1\b/) || nf(s).match(/^\s*(\d+(?:[.,]\d+)?)\s*$/), n = m && +m[1].replace(",", "."); /* dấu phẩy thập phân "17,5 : 1" */ if (m && n >= 4 && n <= 30) add("compr", n); else add("compr", "khac"); }
    if (g.key === "cyl") { const m = nf(s).replace(/\d{2,3}\s*°/g, " ").match(/\d{1,2}/); if (m && +m[0] >= 1) add("cyl", +m[0]); else add("cyl", "khac"); }
    if (g.key === "speed") { const ns = speeds(s); if (ns.length) ns.forEach((n) => add("speed", n)); else add("speed", "khac"); }
    if (g.key === "emission") { const r = SN.normalize({ key: "emission", label: v.label, value: v.value }); let any = false;
      if (r?.cond?.exempt) { add("emis", "exempt"); any = true; }
      for (const x of r?.enum || []) { add("emis", `${x.scale || (/tier|^t\s*\d/i.test(x.text) ? "?tier" : /stage/i.test(x.text) ? "?stage" : "?")}|${x.level}`); any = true; }
      if (!any) add("emis", "khac"); }
  }
  // Nạp khí: NCC khác nhau mỗi nhóm đã xếp, nhóm nhiều NCC nhất (bằng thì cả); khac chỉ khi không ô nào đọc được; luật cũ = mọi nhóm.
  const ga = (e.specs || []).find((g) => g.key === "asp");
  if (ga) {
    const by = {};
    for (const v of ga.values) for (const x of asp(String(v.value))) { (by[x] ||= new Set()); v.suppliers.forEach((y) => by[x].add(y)); }
    const ks = Object.keys(by).filter((x) => any || x !== "khac" || Object.keys(by).length === 1), best = Math.max(...ks.map((x) => by[x].size));
    for (const x of ks) if (any || by[x].size === best) add("asp", x);
  }
  // Bố trí: đọc RIÊNG khỏi số xi lanh, trên MỌI giá trị (soát #1668, Khoa 14/12/2026): bố trí nhiều NCC nhất (NCC khác nhau đếm
  // một lần), bằng thì cả hai; luật cũ (`any`) = mọi bố trí.
  const gc = (e.specs || []).find((g) => g.key === "cyl");
  if (gc) {
    const by = { V: new Set(), L: new Set() };
    for (const v of gc.values) { const t = nf(String(v.value)), l = /\bv\b|\dv\b|v\d|\bv-?type|\bvee\b|°\s*v|v型|-v\b/i.test(t) ? "V" : /\bl\b|\dl\b|l\d|\bl-|-l\b|in\s*-?\s*line|直列|vertical/i.test(t) ? "L" : null; if (l) v.suppliers.forEach((x) => by[l].add(x)); }
    const best = Math.max(by.V.size, by.L.size);
    for (const l of ["L", "V"]) if (by[l].size && (any || by[l].size === best)) add("lay", l);
  }
  const f = std.get(e.key);
  if (f) for (const name of ["cyl", "compr", "speed"]) {
    const c = S.groupOf(name, f);
    if (!c) continue;
    const vs = any || name === "speed" ? c.values : c.values.filter((v) => c.top.includes(v.n));
    k[name] = [...new Set(vs.flatMap((v) => [v.n, ...(v.members || []).map((m) => m.n)]))];
    if (name === "cyl") {
      const lay = (c.layouts || []).filter((l) => l.value === "inline" || l.value === "V"), sup = lay.filter((l) => !l.oneSource);
      const best = Math.max(0, ...sup.map((l) => l.suppliers));
      const ls = (any ? lay : sup.length ? sup.filter((l) => l.suppliers === best) : lay).map((l) => (l.value === "inline" ? "L" : "V"));
      if (ls.length) k.lay = [...new Set(ls)]; else delete k.lay;
    }
  }
  return k;
}
const mine = built.engines.map((e) => indep(e));
const old = built.engines.map((e) => indep(e, true));

// ---------- So ----------
const F0 = { comprFrom: "", comprTo: "", comprNone: "", cyl: "", lay: "", emis: "", gov: "", cool: "", start: "", speed: "", asp: "" };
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
// Model đổi kết quả do luật giá trị chính (so với khớp bất kỳ giá trị): theo trường, và theo từng giá trị (model rời khỏi giá trị đó).
const same = (a, b) => JSON.stringify([...(a || [])].map(String).sort()) === JSON.stringify([...(b || [])].map(String).sort());
const changed = {};
for (const f of ["cyl", "lay", "compr", "asp"]) {
  const idx = old.map((k, i) => (same(k[f], mine[i][f]) ? -1 : i)).filter((i) => i >= 0), lost = {};
  for (const i of idx) for (const x of old[i][f] || []) if (!(mine[i][f] || []).map(String).includes(String(x))) lost[x] = (lost[x] || 0) + 1;
  changed[f] = { models: idx.length, lost, examples: idx.slice(0, 8).map((i) => `${built.engines[i].key} ${JSON.stringify(old[i][f])}→${JSON.stringify(mine[i][f] || [])}`) };
  console.log(`đổi do luật giá trị chính, ${f}: ${idx.length} model; giá trị mất: ${JSON.stringify(lost)}`);
}
// Nạp khí: trang đọc chữ nguồn (bản chuẩn không tải nạp khí lên trang); đối chiếu với trường `aspiration` của bản chuẩn (giá trị
// nhiều NCC nhất, ô cắt cụt đã ghép dòng sau): cùng giá trị / trang Khác mà bản chuẩn có số / trang có mà bản chuẩn không / khác nhau.
if (std.size) {
  const cmp = { same: 0, pageOther: 0, pageOnly: 0, stdOnly: 0, differ: 0, neither: 0 }, ex = [];
  built.engines.forEach((e, i) => {
    const a = ((std.get(e.key) || {}).aspiration || []).filter((x) => ["natural", "turbo", "turbo_aftercooled"].includes(x.value)), top = Math.max(0, ...a.map((x) => x.suppliers || 0));
    const sv = [...new Set(a.filter((x) => (x.suppliers || 0) === top).map((x) => x.value))].sort(), pv = [...(page[i].asp || [])].map(String).sort();
    const pk = pv.filter((x) => x !== "khac");
    if (!sv.length && !pv.length) cmp.neither++;
    else if (!sv.length) cmp.pageOnly++;
    else if (!pv.length) cmp.stdOnly++;
    else if (pv.join() === sv.join()) cmp.same++;
    else if (!pk.length) cmp.pageOther++;
    else { cmp.differ++; if (ex.length < 12) ex.push(`${e.key} trang ${pv} / bản chuẩn ${sv}`); }
  });
  console.log(`nạp khí so bản chuẩn: ${JSON.stringify(cmp)}`); for (const x of ex) console.log("  " + x);
}
const anyChanged = old.filter((k, i) => ["cyl", "lay", "compr"].some((f) => !same(k[f], mine[i][f]))).length;
console.log(`đổi do luật giá trị chính, ít nhất một trong ba ô: ${anyChanged} model`);
if (opt("--json")) fs.writeFileSync(opt("--json"), JSON.stringify({ engines: built.engines.length, std: std.size, viaStd, table, bad, changed, anyChanged }, null, 1));
console.log(bad.length ? `LỆCH ${bad.length}:\n` + bad.map((b) => JSON.stringify(b)).join("\n") : "0 lệch");
process.exit(bad.length ? 1 : 0);
