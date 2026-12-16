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
const std = new Map(), stdDocs = new Map();
if (!process.argv.includes("--no-std")) {
  t = Date.now();
  const { standardOf } = await import("./spec-standard.mjs");
  for (const d of standardOf(list, { built })) if (d.part === "engine") { std.set(d.key, d.fields); stdDocs.set(d.key, d); }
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
    // sname / fields / unread như catGroups của trang (withMakers tách số hãng từ đó).
    const ng = { key: g.catKey, std: c, values: c.values, sname: name, fields: Object.fromEntries(g.fields.filter((x) => f[x]).map((x) => [x, f[x]])), unread: stdDocs.get(e.key)?.unread || null }, i = out.findIndex((x) => x.key === g.catKey);
    if (i >= 0) out[i] = ng; else out.push(ng);
  }
  return out;
};
t = Date.now();
const page = built.engines.map((e) => L.withStd(L.keysOf(e), groupsOf(e)));
console.log(`khoá trang: ${Date.now() - t} ms`);

// ---------- Bộ đọc riêng (không dùng loc-dong-co.js) ----------
const nf = (s) => String(s).normalize("NFKC");
const gov = (s) => { s = nf(s); const o = []; if (/\becu\b|\becm\b|\bems\s*\d?\b|common[\s-]*rail|unit[\s-]*pump|电控/i.test(s)) o.push("ecu"); else if (/electr|电子|电调/i.test(s)) o.push("elec"); if (/m?mechan|机械|^\s*mech\s*$/i.test(s)) o.push("mech"); return o.length ? o : ["khac"]; };
const cool = (s) => { s = nf(s).replace(/\b(?:air|water|oil)[\s-]*(?:to|[-/])[\s-]*(?:air|water)[\s-]*(?:charge[\s-]*)?(?:inter|after)[\s-]*cool\w*/gi, " ").replace(/\bcharge[\s-]*air[\s-]*cool\w*/gi, " "); if (/air\s*[-/]\s*water|water\s*[-/]\s*air|\bto\s+air\b|\bair\s+to\b/i.test(s)) return ["khac"]; const o = []; if (/water|liquid|radiator|wasser|水冷|循环水|冷却水/i.test(s)) o.push("water"); if (/air[\s-]*cool|风冷|luftgek/i.test(s)) o.push("air"); return o.length ? o : ["khac"]; };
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
// Công suất động cơ (loc-dong-co-cs, Khoa 15/12/2026), viết riêng: số + đơn vị NGUỒN GHI. Chữ catalog đọc bằng spec-norm (như mọi số của
// bộ đo này), lấy lại số HP / PS gốc khi spec-norm đã đổi sang kW; bản chuẩn đọc thẳng values của groupOf("power"). "kW|n", "HP|n", "PS|n",
// "kW|a-b"; còn lại "khac".
const UNIT = { kW: "kW", hp: "HP", HP: "HP", bhp: "HP", PS: "PS" }, okP = (n) => typeof n === "number" && n > 0 && n <= 20000;
function powCat(v) {
  const r = SN.normalize({ key: "engPower", label: v.label, value: v.value });
  if (!r) return ["khac"];
  const u = UNIT[r.conv?.from?.unit || r.unit];
  if (!u) return ["khac"];
  if (r.conv?.from) return okP(r.conv.from.num) ? [`${u}|${r.conv.from.num}`] : ["khac"];
  if (r.num != null) return okP(r.num) ? [`${u}|${r.num}`] : ["khac"];
  if (r.range) return okP(r.range[0]) && okP(r.range[1]) && r.range[0] < r.range[1] ? [`${u}|${r.range[0]}-${r.range[1]}`] : ["khac"];
  const xs = r.options || [];
  return xs.length && xs.every(okP) ? xs.map((n) => `${u}|${n}`) : ["khac"];
}
function powGroup(c) {
  const out = [];
  for (const v of c?.values || []) {
    const u = v.col === "kwm" ? "kW" : v.col === "hp" ? (v.label.endsWith(" PS") ? "PS" : "HP") : null, ns = (v.nums || []).filter(okP);
    const ids = !u || !ns.length ? ["khac"] : v.range && ns.length === 2 ? [`${u}|${ns[0]}-${ns[1]}`] : ns.map((n) => `${u}|${n}`);
    for (const x of ids) if (!out.includes(x)) out.push(x);
  }
  return out;
}
// Khí thải của tờ hãng {scale, level, word?} → mã ô lọc (bảng tường minh viết riêng): thang null → chữ nguồn giữ ở `word` ("Tier" →
// "?tier", "Stage" → "?stage", loc-dong-co-tiep C2), không có chữ → "?".
const EMIS_SC = new Set(["EPA Tier", "EU Stage", "CN", "Euro", "IMO"]);
const noScale = (x) => (x.word === "Tier" ? "?tier" : x.word === "Stage" ? "?stage" : "?");
const emisSheet = (x) => (!x || typeof x !== "object" ? "khac" : (x.scale == null || EMIS_SC.has(x.scale)) && /^[1-6](A|B|F|i)?$/.test(String(x.level ?? "")) ? `${x.scale ?? noScale(x)}|${x.level}` : "khac");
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
    if (g.key === "engPower") powCat(v).forEach((x) => add("pow", x));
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
    // `nums`: ô hai tốc độ / khoảng của bản chuẩn (dong-co-chuan-hoa-43): mỗi số nguồn ghi là một giá trị.
    k[name] = [...new Set(vs.flatMap((v) => [v.n, ...(v.nums || []), ...(v.members || []).map((m) => m.n)]).filter(Number.isFinite))];
    if (name === "cyl") {
      const lay = (c.layouts || []).filter((l) => l.value === "inline" || l.value === "V"), sup = lay.filter((l) => !l.oneSource);
      const best = Math.max(0, ...sup.map((l) => l.suppliers));
      const ls = (any ? lay : sup.length ? sup.filter((l) => l.suppliers === best) : lay).map((l) => (l.value === "inline" ? "L" : "V"));
      if (ls.length) k.lay = [...new Set(ls)]; else delete k.lay;
    }
  }
  // Công suất: nhóm power của bản chuẩn có số → thay chữ catalog (mọi giá trị).
  const cp = f && S.groupOf("power", f);
  if (cp) { const ps = powGroup(cp); if (ps.length) k.pow = ps; else delete k.pow; }
  return k;
}
const mine0 = built.engines.map((e) => indep(e));
const old = built.engines.map((e) => indep(e, true));

// ---------- Số của HÃNG (man-dong-co-3, Khoa 14/12/2026), bộ đọc riêng ----------
// Doc có `makers`: nhóm có số của hãng thì khoá = mọi số hãng (chi tiết in đậm hết); không thì như trên. Số hãng: bản chuẩn = mục có cờ
// `maker`, id ∩ makers, đọc lại bằng groupOf (dữ liệu), bỏ nếu tách làm mất một chữ đang hiện; đường cũ = giá trị catalog có NCC hãng;
// nhóm đường cũ không có giá trị nào của hãng mà doc ghi khoá đó ở `makerKeys` = chữ của mục có cờ (điều tốc / làm mát / khởi động / nạp khí).
const docs = stdDocs;
const SHEET = { gov: "governor", cooling: "cooling", start: "starting", asp: "aspiration" };
const labels = (c) => (c ? [...c.values.flatMap((v) => (v.written ? v.written.map((w) => w.label) : [v.label])), ...(c.layouts || []).map((l) => `bố trí ${l.vi}`)] : []);
function withMk(e, k0) {
  const doc = docs.get(e.key), mk = new Set(doc?.makers || []);
  if (!mk.size) return k0;
  const k = JSON.parse(JSON.stringify(k0)), own = (ids) => (ids || []).filter((x) => mk.has(x));
  const fake = (vals) => indep({ specs: vals }), FK = { cyl: "cyl", compr: "compr", speed: "speed", emission: "emis", gov: "gov", cooling: "cool", start: "start", asp: "asp", engPower: "pow" };
  // Khí thải tờ hãng (loc-dong-co-cs): mục có cờ maker của trường emission, id ∩ makers, khi doc ghi khoá emission ở makerKeys.
  const emisMk = () => (doc.makerKeys || []).includes("emission") ? [...new Set((doc.fields.emission || []).filter((it) => it && it.maker && own(it.ids).length).flatMap((it) => (Array.isArray(it.value) ? it.value : [it.value]).map(emisSheet)))] : [];
  // Không NCC nào ghi khí thải (không có nhóm) mà tờ hãng có: chi tiết thêm dòng của mục → ô lọc theo tờ.
  if (!groupsOf(e).some((g) => g.key === "emission")) { const xs = emisMk(); if (xs.length) k.emis = xs; }
  // Cùng cách cho điều tốc / làm mát / khởi động / nạp khí (loc-dong-co-tiep C3): không nhóm nào mà doc ghi khoá ở makerKeys → chữ của
  // mục có cờ maker (id ∩ makers), mỗi giá trị đọc riêng bằng indep rồi hợp lại; nạp khí đọc cả tập (nhóm nhiều NCC nhất).
  for (const [key, fld] of Object.entries(SHEET)) {
    if (groupsOf(e).some((g) => g.key === key && g.scope !== "genset") || !(doc.makerKeys || []).includes(key)) continue;
    const vs = (doc.fields[fld] || []).filter((it) => it && it.maker && own(it.ids).length).map((it) => ({ value: `${it.value}${it.unit ? ` ${it.unit}` : ""}`, label: "", suppliers: own(it.ids) }));
    if (!vs.length) continue;
    const f = FK[key], got = key === "asp" ? fake([{ key, values: vs }]).asp || [] : [...new Set(vs.flatMap((v) => fake([{ key, values: [v] }])[f] || []))];
    if (got.length) k[f] = got;
  }
  for (const g of groupsOf(e)) { // chỉ lấy danh sách nhóm (khoá + giá trị catalog); số bản chuẩn đọc lại từ doc bên dưới
    if (!FK[g.key] || g.scope === "genset") continue;
    const name = { cyl: "cyl", compr: "compr", speed: "speed", engPower: "power" }[g.key], c = name && S.groupOf(name, doc.fields);
    let got = null;
    if (c) {
      const fs = S.GROUPS[name].fields, a = {}, b = {};
      let bad = false;
      for (const f of fs) for (const it of doc.fields[f] || []) {
        if (!it || !it.maker) { (b[f] ||= []).push(it); continue; }
        if (!Array.isArray(it.ids)) { bad = true; break; }
        const o = own(it.ids), r = it.ids.filter((x) => !mk.has(x));
        if (!o.length) { (b[f] ||= []).push(it); continue; }
        (a[f] ||= []).push({ ...it, ids: o, suppliers: o.length }); if (r.length) (b[f] ||= []).push({ ...it, ids: r, suppliers: r.length });
      }
      if (bad || !Object.keys(a).length) continue;
      const ca = S.groupOf(name, a, String, null, { part: true }), cb = Object.keys(b).length ? S.groupOf(name, b, String, doc.unread, { part: true }) : null;
      const have = new Set([...labels(ca), ...labels(cb)]);
      if (!ca || !labels(S.groupOf(name, doc.fields, String, doc.unread)).every((t) => have.has(t))) continue;
      const ns = name === "power" ? powGroup(ca) : [...new Set(ca.values.flatMap((v) => [v.n, ...(v.nums || []), ...(v.members || []).map((m) => m.n)]).filter(Number.isFinite))];
      got = { [FK[g.key]]: ns };
      if (name === "cyl") { const ls = [...new Set((ca.layouts || []).filter((l) => l.value === "inline" || l.value === "V").map((l) => (l.value === "inline" ? "L" : "V")))]; if (ls.length) got.lay = ls; }
    } else {
      let vs = g.values.filter((v) => own(v.suppliers).length).map((v) => ({ ...v, suppliers: own(v.suppliers) }));
      if (!vs.length && g.key === "emission") { const xs = emisMk(); if (xs.length) k.emis = xs; continue; }
      if (!vs.length && SHEET[g.key] && (doc.makerKeys || []).includes(g.key)) vs = (doc.fields[SHEET[g.key]] || []).filter((it) => it && it.maker && own(it.ids).length).map((it) => ({ value: `${it.value}${it.unit ? ` ${it.unit}` : ""}`, label: "", suppliers: own(it.ids) }));
      if (!vs.length) continue;
      // indep đọc giá trị chính cho xi lanh / tỉ số nén; số hãng: mọi giá trị → mỗi giá trị đọc riêng rồi hợp lại.
      got = {};
      for (const v of vs) { const r = fake([{ key: g.key, values: [v] }]); for (const [f, xs] of Object.entries(r)) for (const x of xs) { (got[f] ||= []); if (!got[f].includes(x)) got[f].push(x); } }
      if (g.key === "cyl") { const r = fake([{ key: "cyl", values: vs }]); if (r.lay) got.lay = r.lay; else delete got.lay; }
      if (g.key === "asp") got.asp = fake([{ key: "asp", values: vs }]).asp || [];
    }
    const f = FK[g.key];
    if ((got[f] || []).length) k[f] = got[f]; else delete k[f];
    if (g.key === "cyl" && (got.lay || []).length) k.lay = got.lay;
  }
  return k;
}
const mine = docs.size ? built.engines.map((e, i) => withMk(e, mine0[i])) : mine0;
// Trang: withMakers(withStd(keysOf)) với makers / makerKeys / sheet như lượt ?makers=1.
if (docs.size) {
  const { makersRowOf, MAKER_SHEET } = await import(pathToFileURL(path.join(ROOT, "..", "web", "api", "specstd.js")).href);
  built.engines.forEach((e, i) => {
    const d = docs.get(e.key);
    if (!d?.makers?.length) return;
    const r = makersRowOf({ id: d.id, makers: d.makers, makerKeys: d.makerKeys, ...Object.fromEntries(MAKER_SHEET.map((f) => [`s_${f}`, d.fields[f]])) });
    page[i] = L.withMakers(page[i], groupsOf(e), new Set(r.makers), { keys: new Set(r.makerKeys), sheet: r.sheet || null });
  });
  const sameK = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  console.log(`theo số hãng: ${built.engines.filter((e, i) => !sameK(Object.fromEntries(Object.entries(mine[i]).map(([f, x]) => [f, [...x].map(String).sort()])), Object.fromEntries(Object.entries(mine0[i]).map(([f, x]) => [f, [...x].map(String).sort()])))).length} model đổi khoá so với không theo hãng`);
}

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
// Công suất động cơ (loc-dong-co-cs): (1) khoá từng động cơ bằng nhau; (2) mọi khoảng lọc theo kWm và HP (bước 5 tới 100, 25 tới 1000, 100
// tới 4000; rộng 10 / 50 / 200 / để trống "đến"), mỗi số có ghi làm khoảng [số, số] theo đơn vị của nó, và "chưa có số": tập model khớp
// `matches` = tập tính lại ở đây. Quy đổi tính tay: 1 hp = 0,7457 kW, 1 PS = 0,73549875 kW (NIST SP 811, cùng số của web/conversions.js).
const sortStr = (xs) => JSON.stringify([...(xs || [])].map(String).sort());
const powKeyBad = built.engines.map((e, i) => (sortStr(page[i].pow) === sortStr(mine[i].pow) ? null : `${e.key} trang ${sortStr(page[i].pow)} / riêng ${sortStr(mine[i].pow)}`)).filter(Boolean);
for (const x of powKeyBad.slice(0, 20)) bad.push({ field: "pow", key: x });
if (powKeyBad.length > 20) bad.push({ field: "pow", more: powKeyBad.length - 20 });
const KW = { kW: 1, HP: 0.7457, PS: 0.73549875 }, toKw = (u, n) => (u === "kW" || n <= 0 ? n : n * KW[u]);
const powVals = (k) => (k.pow || []).map((id) => id.match(/^(kW|HP|PS)\|(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/)).filter(Boolean).map((m) => ({ u: m[1], a: +m[2], b: m[3] ? +m[3] : +m[2] }));
const hand = (k, lo, hi, fu) => powVals(k).some((x) => { const c = (u, n) => (x.u === fu ? n : toKw(u, n)); const a = c(x.u, x.a), b = c(x.u, x.b), l = lo == null ? null : c(fu, lo), h = hi == null ? null : c(fu, hi); return (l == null || b >= l) && (h == null || a <= h); });
const powRanges = [];
for (let lo = 0; lo <= 4000; lo += lo < 100 ? 5 : lo < 1000 ? 25 : 100) for (const w of [10, 50, 200, null]) powRanges.push([lo, w == null ? null : lo + w]);
for (const k of mine) for (const x of powVals(k)) if (x.u !== "PS") powRanges.push([x.a, x.a, x.u], [x.b, x.b, x.u]);
const seenR = new Set();
let powTried = 0;
for (const [lo, hi, only] of powRanges) for (const fu of only ? [only] : ["kW", "HP"]) {
  const id = `${fu}|${lo}|${hi}`;
  if (seenR.has(id)) continue;
  seenR.add(id); powTried++;
  const f = { ...F0, powFrom: String(lo), powTo: hi == null ? "" : String(hi), powUnit: fu };
  const a = page.map((k, i) => (L.matches(k, f) ? i : -1)).filter((i) => i >= 0);
  const b = mine.map((k, i) => (hand(k, lo, hi, fu) ? i : -1)).filter((i) => i >= 0);
  if (a.join() !== b.join()) bad.push({ field: "pow", value: id, page: a.length, indep: b.length, only: [...a.filter((i) => !b.includes(i)), ...b.filter((i) => !a.includes(i))].slice(0, 5).map((i) => built.engines[i].key) });
}
{
  const a = page.map((k, i) => (L.matches(k, { ...F0, powNone: "1" }) ? i : -1)).filter((i) => i >= 0);
  const b = mine.map((k, i) => (!powVals(k).length ? i : -1)).filter((i) => i >= 0);
  if (a.join() !== b.join()) bad.push({ field: "pow", value: "none", page: a.length, indep: b.length });
  const fc = L.facets(page);
  if (fc.powNone !== b.length || fc.pow !== mine.length - b.length) bad.push({ field: "pow", value: "facets", page: [fc.pow, fc.powNone], indep: [mine.length - b.length, b.length] });
  const src = { maker: 0, std: 0, cat: 0 };
  built.engines.forEach((e, i) => { if (!powVals(mine[i]).length) return; if (sortStr(mine[i].pow) !== sortStr(mine0[i].pow)) src.maker++; else if (std.get(e.key) && S.groupOf("power", std.get(e.key))) src.std++; else src.cat++; });
  console.log(`công suất động cơ: ${mine.length - b.length} có số (theo số hãng ${src.maker}, bản chuẩn NCC ${src.std}, chữ catalog ${src.cat}), ${b.length} chưa có số (${mine.filter((k) => (k.pow || []).length && !powVals(k).length).length} có ghi mà chữ không đọc ra số / không ghi đơn vị); ${powTried} khoảng lọc đã thử`);
  table.push({ field: "pow", value: "none", label: "Chưa có số", models: a.length });
  if (opt("--pow-tsv")) fs.writeFileSync(opt("--pow-tsv"), "khoa\tmodel\thang\tnguon\tpow\n" + built.engines.map((e, i) => [e.key, e.model, e.make || "", !powVals(mine[i]).length ? "chua-co-so" : sortStr(mine[i].pow) !== sortStr(mine0[i].pow) ? "so-hang" : std.get(e.key) && S.groupOf("power", std.get(e.key)) ? "ban-chuan" : "catalog", (mine[i].pow || []).join(" ")].join("\t")).join("\n") + "\n");
}
// Theo bản chuẩn / theo chữ nguồn: số model mỗi trường nhóm bản chuẩn thay đường cũ.
const viaStd = Object.fromEntries(["cyl", "compr", "speed"].map((n) => [n, built.engines.filter((e) => std.get(e.key) && S.groupOf(n, std.get(e.key))).length]));
console.log(`model theo bản chuẩn: xi lanh ${viaStd.cyl}, tỉ số nén ${viaStd.compr}, tốc độ ${viaStd.speed}`);
for (const r of table) console.log(`${r.field}\t${r.label}\t${r.models}`);
// Model đổi kết quả do luật giá trị chính (so với khớp bất kỳ giá trị): theo trường, và theo từng giá trị (model rời khỏi giá trị đó).
const same = (a, b) => JSON.stringify([...(a || [])].map(String).sort()) === JSON.stringify([...(b || [])].map(String).sort());
const changed = {};
for (const f of ["cyl", "lay", "compr", "asp"]) {
  // So với khoá KHÔNG theo số hãng (mine0): chỉ đo luật giá trị chính.
  const idx = old.map((k, i) => (same(k[f], mine0[i][f]) ? -1 : i)).filter((i) => i >= 0), lost = {};
  for (const i of idx) for (const x of old[i][f] || []) if (!(mine0[i][f] || []).map(String).includes(String(x))) lost[x] = (lost[x] || 0) + 1;
  changed[f] = { models: idx.length, lost, examples: idx.slice(0, 8).map((i) => `${built.engines[i].key} ${JSON.stringify(old[i][f])}→${JSON.stringify(mine0[i][f] || [])}`) };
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
const anyChanged = old.filter((k, i) => ["cyl", "lay", "compr"].some((f) => !same(k[f], mine0[i][f]))).length;
console.log(`đổi do luật giá trị chính, ít nhất một trong ba ô: ${anyChanged} model`);
if (opt("--json")) fs.writeFileSync(opt("--json"), JSON.stringify({ engines: built.engines.length, std: std.size, viaStd, table, bad, changed, anyChanged }, null, 1));
// --keys <tệp>: khoá lọc của trang từng động cơ (mỗi dòng: khoá, model, hãng, JSON khoá) để so trước ↔ sau giữa hai lượt chạy.
if (opt("--keys")) fs.writeFileSync(opt("--keys"), built.engines.map((e, i) => [e.key, e.model, e.make || "", JSON.stringify(Object.fromEntries(Object.entries(page[i]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([f, x]) => [f, [...x].map(String).sort()])))].join("\t")).join("\n") + "\n");
console.log(bad.length ? `LỆCH ${bad.length}:\n` + bad.map((b) => JSON.stringify(b)).join("\n") : "0 lệch");
process.exit(bad.length ? 1 : 0);
