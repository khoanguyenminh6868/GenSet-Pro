// node cand.mjs <repoRoot> <out.json>: (1) geoRows của MỌI động cơ (tốt / xấu); (2) top 30 + dropped của vài gói giả.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [root, out] = process.argv.slice(2);
const CB = await import(pathToFileURL(path.join(root, "suppliers", "config-bot.mjs")).href);
const C = globalThis.GenbidCatalog;
const cn = path.join(root, "suppliers", "cn");
const S = fs.readdirSync(cn).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(cn, f), "utf8"))).filter((s) => s.status !== "incomplete");
const cat = C.build(S);
const facts = CB.modelFacts(cat, S);
const rowsMap = new Map();
for (const s of S) for (const [ti, t] of (s.specTables || []).entries()) rowsMap.set(`${s.id}|${ti}`, t.rows || []);
const geo = {};
for (const e of cat.engines) { const g = CB.geoRows(e.uses, rowsMap); if (g.good || g.bad) geo[e.key] = [g.good, g.bad]; }
const free = (text) => ({ ...CB.hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const TENDERS = [
  ["W1 30 kVA 4 xl ≥ 4.3 L", 30, "Máy phát điện 30 kVA. Động cơ diesel 4 xi lanh, dung tích xi lanh ≥ 4,3 lít."],
  ["W2 1650 kVA ≥ 90 L", 1650, "Máy phát điện 1650 kVA. Động cơ diesel 12 xi lanh, dung tích xi lanh ≥ 90 lít."],
  ["W3 1000 kVA 12 xl", 1000, "Máy phát điện 1000 kVA. Động cơ diesel 12 xi lanh, dung tích ≥ 37 lít."],
  ["W4 20 kVA 3 xl", 20, "Máy phát điện 20 kVA. Động cơ diesel 3 xi lanh, dung tích ≥ 1,4 lít."],
  ["W5 800 kVA ≥ 16 L", 800, "Máy phát điện 800 kVA. Động cơ diesel 6 xi lanh, dung tích xi lanh ≥ 16 lít."],
  ["W6 40 kVA 4 xl ≥ 2 L", 40, "Máy phát điện 40 kVA. Động cơ diesel 4 xi lanh, dung tích ≥ 2 lít."],
  ["G1 550 kVA ≥ 14 L", 550, "Máy phát điện diesel công suất liên tục 550 kVA. Động cơ: dung tích xi lanh ≥ 14 lít; số xi lanh ≥ 6."],
  ["G2 1500 kVA ≥ 40 L ≥ 16 xl", 1500, "Máy phát điện 1500 kVA. Động cơ diesel: dung tích xi lanh ≥ 40 lít; số xi lanh ≥ 16."],
  ["G3 100 kVA ≥ 6 L", 100, "Máy phát điện 100 kVA. Động cơ diesel 6 xi lanh, dung tích xi lanh ≥ 6 lít."],
  ["G4 30 kVA ≥ 2 L", 30, "Máy phát điện 30 kVA. Động cơ diesel, dung tích xi lanh ≥ 2 lít."],
  ["G5 250 kVA ≥ 12 L", 250, "Máy phát điện 250 kVA. Động cơ diesel, dung tích xi lanh ≥ 12 lít, 6 xi lanh thẳng hàng."],
  ["G6 700 kVA ≥ 29 L", 700, "Máy phát điện 700 kVA. Động cơ diesel, dung tích xi lanh ≥ 29 lít."],
];
const res = {};
for (const [name, kva, text] of TENDERS) {
  const r = CB.candidates(cat, { value: kva, unit: "kVA" }, free(text), { suppliers: S, facts });
  const key = (x) => `${x.u.supplierId}|${x.e?.key ?? x.e?.model}|${x.u.genset ?? ""}|${String(x.u.line ?? "").slice(0, 60)}`;
  res[name] = { top: (r.top || []).map((x) => [key(x), x.score]), dropped: (r.dropped || []).map((d) => [key(d), (d.ruled || []).join(",")]), all: (r.all || []).length };
}
fs.writeFileSync(out, JSON.stringify({ geo, res }));
console.log("ok", Object.keys(geo).length);
