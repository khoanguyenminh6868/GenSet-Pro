// node oldnew.mjs <wt> <id> — so bản ghi bảng cũ n2001+ ↔ bảng tờ mới n1001+ cùng URL (cùng tổ máy + loại): mọi ô cũ có mà mới không có / khác
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const url = new Map(S.sources.map((s) => [s.n, s.url]));
const recs = C.fromSupplier(S);
const oldR = recs.filter((o) => o.n >= 2001 && o.n <= 2999), newR = recs.filter((o) => C.isSheetNo(+o.n));
const cells = (o) => {
  const m = { model: o.model, genset: o.genset, makes: (o.makes || []).map((x) => x.name).join(","), freq: o.freq ?? "", other: o.other ?? "" };
  for (const [l, p] of Object.entries(o.power || {})) for (const k of ["kW", "kVA"]) if (p[k] != null) m[`power.${l}.${k}`] = p[k];
  for (const sp of o.specs || []) m[`spec.${sp.key}`] = sp.value;
  return m;
};
let n = 0;
for (const o of oldR) {
  const nw = newR.filter((x) => url.get(x.n) === url.get(o.n) && x.kind === o.kind && C.keyOf(x.model) === C.keyOf(o.model));
  const a = cells(o);
  if (!nw.length) { console.log(`MẤT\t${o.n}\t${o.kind}\t${o.genset}\t${o.model}\tkhông có bản ghi mới cùng URL + loại + mã`); n++; continue; }
  const b = cells(nw[0]);
  for (const [k, v] of Object.entries(a)) if (v !== "" && String(b[k] ?? "") !== String(v)) { console.log(`${b[k] == null || b[k] === "" ? "MẤT-Ô" : "KHÁC"}\t${o.n}→${nw[0].n}\t${o.kind}\t${o.genset}\t${k}\tcũ ${v}\tmới ${b[k] ?? ""}`); n++; }
}
console.error(`${id}: ${oldR.length} bản ghi cũ, ${newR.length} mới, ${n} ô cũ mất / khác`);
