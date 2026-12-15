// Soát: ctlDeviceOf trên mọi model BĐK có tờ hãng; in model bị gắn thiết bị + đầu tờ, và model KHÔNG gắn nhưng đầu tờ có chữ nghi ngờ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const WT = process.argv[2];
process.env.GENBID_SPEC_NORM = "1"; process.env.GENBID_STD_ENGINE = "0";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const CN = path.join(WT, "suppliers", "cn");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const facts = B.modelFacts(CAT.build(sups), sups);
const byId = new Map(sups.map((s) => [s.id, s]));
const SUS = /mains|bus\s?-?tie|display|drive|transfer|scada|remote|synchron|sync lock|DC gen|switchgear|monitor|gateway|module|extension|I\/O|expansion/i;
const rows = [];
for (const k of [...facts.keys()].filter((y) => y.startsWith("controller:")).sort()) {
  const fl = facts.get(k);
  const sm = fl.find((f) => f.sheetModel)?.sheetModel || k.slice(11);
  const x = CAT.controllersIn(sm).find((y) => y.model && CAT.keyOf(y.model) === k.slice(11));
  const model = x?.model || sm;
  const dev = B.ctlDeviceOf(facts, sups, model);
  const f = fl.find((g) => byId.get(g.supplierId)?.role === "controller_maker");
  let head = "";
  if (f) { const t = (byId.get(f.supplierId).specTables || []).find((y) => y.n === f.n); if (t) head = [t.title || "", ...(t.rows || []).slice(0, 8)].join(" ").replace(/\|/g, " ").replace(/\s+/g, " ").slice(0, 260); }
  rows.push({ key: k, model, brand: x?.brand || "", maker: !!f, dev, sus: !dev && f && SUS.test(head), head });
}
console.log("tổng", rows.length, "có tờ hãng", rows.filter((r) => r.maker).length, "gắn thiết bị", rows.filter((r) => r.dev).length);
console.log("== GẮN THIẾT BỊ");
for (const r of rows.filter((r) => r.dev)) console.log(`${r.brand} | ${r.model} | ${r.dev} | ${r.head.slice(0, 160)}`);
console.log("== KHÔNG GẮN, đầu tờ có chữ nghi ngờ");
for (const r of rows.filter((r) => r.sus)) console.log(`${r.brand} | ${r.model} | ${r.head.slice(0, 200)}`);
