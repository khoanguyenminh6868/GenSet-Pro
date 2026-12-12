import fs from "node:fs";
import { loadSide, records } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const A = records(loadSide("/tmp/claude-0/s/828713008444/scratchpad/wt-base")), B = records(loadSide("/tmp/claude-0/s/828713008444/scratchpad/wt-pr"));
const out = []; let all = 0;
const specsOf = (o) => Object.fromEntries((o.specs||[]).map(s => [s.key, s.value]));
for (const [k, o] of B) {
  const a = A.get(k);
  if (!a) { out.push({k, type:"NEW", sup:o.supplierId, n:o.n, kind:o.kind, model:o.model, genset:o.genset, specs:o.specs, line:o.line}); continue; }
  const sa = specsOf(a), sb = specsOf(o);
  const keys = new Set([...Object.keys(sa), ...Object.keys(sb)]);
  for (const f of keys) if (sa[f] !== sb[f]) out.push({k, type:"CHG", f, old:sa[f], new:sb[f], sup:o.supplierId, n:o.n, kind:o.kind, model:o.model, line:o.line});
  for (const f of ["model","genset","power","freq","make","other"]) if (JSON.stringify(a[f]) !== JSON.stringify(o[f])) out.push({k, type:"FIELD", f, old:a[f], new:o[f]});
}
for (const [k] of A) if (!B.has(k)) out.push({k, type:"LOST"});
fs.writeFileSync("chk1.json", JSON.stringify(out, null, 1));
console.log(out.length, out.filter(x=>x.type==="NEW").length, out.filter(x=>x.type==="CHG").length, out.filter(x=>x.type==="FIELD").length, out.filter(x=>x.type==="LOST").length);
console.log(JSON.stringify(out[0]), JSON.stringify(out.find(x=>x.type==="NEW")));
