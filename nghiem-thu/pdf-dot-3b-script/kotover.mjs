// node kotover.mjs <wt> <kot.json> <kots.json> — mỗi dòng nhận: đã có bản ghi koten cùng model (+ động cơ)? ở bảng n nào? công suất giống?
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, kf, sf] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/koten-power.json"), "utf8"));
const recs = C.fromSupplier(S, []).filter((o) => o.kind === "engine" && o.genset);
const rows = [];
for (const f of JSON.parse(fs.readFileSync(kf, "utf8"))) for (const r of f.rows) if (r.keep.engine) rows.push({ src: f.name, ...r });
for (const r of JSON.parse(fs.readFileSync(sf, "utf8"))) if (r.keep.engine) rows.push({ src: r.name, model: r.model, keep: r.keep });
const cnt = {};
const out = [];
for (const r of rows) {
  const same = recs.filter((o) => C.keyOf(o.genset) === C.keyOf(r.model));
  const sameE = same.filter((o) => C.keyOf(o.model) === C.keyOf(r.keep.engine));
  const pw = (o) => JSON.stringify([o.power?.prime?.kW, o.power?.prime?.kVA, o.power?.standby?.kW, o.power?.standby?.kVA]);
  const mine = JSON.stringify([...r.keep.prime, ...r.keep.standby]);
  let k;
  if (!same.length) k = "moi";
  else if (!sameE.length) k = "co-model-khac-dong-co";
  else if (sameE.every((o) => pw(o) === mine)) k = "trung";
  else k = "trung-khac-cong-suat";
  cnt[k] = (cnt[k] || 0) + 1;
  out.push([k, r.src, r.model, r.keep.engine, mine, same.map((o) => `n${o.n}:${o.model}:${pw(o)}`).join(" ")].join("\t"));
}
console.log(cnt);
fs.writeFileSync(path.join(path.dirname(kf), "kotover.tsv"), out.join("\n") + "\n");
const byN = {};
for (const l of out) for (const m of l.split("\t")[5].matchAll(/n(\d+):/g)) byN[m[1]] = (byN[m[1]] || 0) + 1;
console.log(byN);
