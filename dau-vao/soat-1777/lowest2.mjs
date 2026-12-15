// Công cụ tự viết (soát #1777): chạy lowestCtlRows trên mọi chữ HSMT của bidhist, ở một cây mã.
//   node lowest.mjs <cây mã> <bidhist.json> <out.json>
// Danh sách bộ: mọi model BĐK có tờ của hãng điều khiển (controller_maker) trong facts, như makerOnes của catalogMd (tập cha của withSheet).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [WT, BID, OUT] = process.argv.slice(2);
process.env.GENBID_SPEC_NORM = "1"; process.env.GENBID_STD_ENGINE = "0";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CM = await import(pathToFileURL(path.join(WT, "suppliers", "ctl-module.mjs")).href);
const CAT = globalThis.GenbidCatalog, BP = globalThis.GenbidBidprice;
const CN = path.join(WT, "suppliers", "cn");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const full = CAT.build(sups), facts = B.modelFacts(full, sups);
const docs = JSON.parse(fs.readFileSync(BID, "utf8")).docs;
const HT = process.argv[5] ? JSON.parse(fs.readFileSync(process.argv[5], "utf8")) : {};
const hist = [...Object.values(docs).map((x) => x.d).filter((d) => d && d.config?.text).map((d) => ({ notifyNo: "lo:" + d.notifyNo, bidName: d.bidName, config: { text: d.config.text } })),
  ...Object.entries(HT).filter(([, v]) => v?.text).map(([id, v]) => ({ notifyNo: "hsmt:" + id, bidName: "", config: { text: v.text } }))];
const kinds = CM.ctlKinds(sups, { modelsIn: B.ctlModelsIn });
const models = [];
for (const k of [...facts.keys()].filter((y) => y.startsWith("controller:")).sort()) {
  const fl = facts.get(k);
  if (!process.env.ALL && !fl.some((f) => sups.find((s) => s.id === f.supplierId)?.role === "controller_maker")) continue;
  const sm = fl.find((f) => f.sheetModel)?.sheetModel || k.slice(11);
  const x = CAT.controllersIn(sm).find((y) => y.model && CAT.keyOf(y.model) === k.slice(11));
  if (x && !models.includes(x.model)) models.push(x.model);
}
console.error("models", models.length, "gói", hist.length);
const out = { models, packs: {} };
let n = 0;
for (const d of hist) {
  const text = d.config.text, key = d.notifyNo + "|" + (d.bidName || "").slice(0, 40);
  let L;
  try { L = B.lowestCtlRows(models, facts, sups, text, kinds); } catch (e) { out.packs[key] = { error: String(e.message || e).slice(0, 200) }; continue; }
  if (!L) continue;
  n++;
  const o = {};
  for (const [make, { rows, pick }] of L.byMake) {
    o[make] = { pick: pick ? `${pick.model}${pick.modules?.length ? "+" + pick.modules.map((m) => m.model).join("+") : ""} ${pick.met}/${pick.total} step${pick.step}` : null,
      rows: rows.map((r) => `${r.model}${r.modules?.length ? "+" + r.modules.map((m) => m.model).join("+") : ""} ${r.met}/${r.total} step${r.step}${r.device ? " DEVICE:" + r.device : ""}`) };
  }
  out.packs[key] = o;
}
console.error("gói có kết quả", n);
fs.writeFileSync(OUT, JSON.stringify(out));
