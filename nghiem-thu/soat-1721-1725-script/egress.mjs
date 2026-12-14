import fs from "node:fs";import path from "node:path";import zlib from "node:zlib";import { pathToFileURL } from "node:url";
const sizes = async (wt, dump, tag) => {
  const API = await import(pathToFileURL(path.resolve(wt, "web/api/specstd.js")).href);
  const docs = JSON.parse(fs.readFileSync(dump, "utf8")).filter((d) => d.part === "engine");
  let list = 0, part = 0; const per = new Map();
  for (const d of docs) {
    const x = { id: d.id, hash: d.hash, model: d.model, make: d.make, ...Object.fromEntries(Object.keys(d.fields).map((f) => [`f_${f}`, d.fields[f]])) };
    const r = API.rowOf(x, Object.keys(d.fields), false, true, false);
    const rs = JSON.stringify({ ...r, ...(d.makers ? { makers: d.makers, makerKeys: d.makerKeys || [] } : {}) });
    list += rs.length;
    const p = JSON.stringify(API.partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key));
    part += p.length; per.set(d.id, { hash: d.hash, p: p.length });
  }
  console.log(tag, "docs", docs.length, "list(sup=1) bytes", list, "partDoc bytes", part);
  return per;
};
const m = await sizes("wA", "dM.json", "main+1721");
const b = await sizes("wB", "dB.json", "branch");
let ch = 0, chBytes = 0; for (const [id, v] of b) if (m.get(id).hash !== v.hash) { ch++; chBytes += v.p; }
console.log("changed-hash docs", ch, "partDoc bytes of changed (branch)", chBytes);
