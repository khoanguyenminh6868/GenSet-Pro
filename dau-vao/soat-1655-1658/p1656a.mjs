import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1656"), B = await load("wb1656");
const rn = N.records(), rb = B.records();
const kw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k[0]}${o.power[k].kVA??"·"}/${o.power[k].kW??"·"}`:"").filter(Boolean).join(" ");
const eng = (o)=>o.model;
const changed = [];
for (const [k,o] of rn) { if (o.supplierId!=="fdk-energy") continue; const b = rb.get(k); if (!b) {changed.push({k,add:1,o});continue;} if (b.genset!==o.genset) changed.push({k,b,o}); }
for (const [k,b] of rb) if (b.supplierId==="fdk-energy" && !rn.has(k)) changed.push({k,gone:1,b});
console.log("changed genset records", changed.length, "gone/add", changed.filter(c=>c.add||c.gone).length);
// per table pairs
const tabs = new Map();
for (const c of changed) { if(!c.o||!c.b) continue; const t=c.o.n+"|"+c.o.table; if(!tabs.has(t)) tabs.set(t,[]); tabs.get(t).push(c);}
console.log("tables", tabs.size);
const names = new Map(); for (const [t,l] of tabs){ const s = new Set(l.map(c=>c.b.genset+" -> "+c.o.genset)); names.set(t,[...s]); }
let i=0; for (const [t,v] of names){ if(i++<12) console.log(t, v.join(" ; ")); }
fs.writeFileSync("p1656-changed.json", JSON.stringify(changed.map(c=>({k:c.k,b:c.b&&{genset:c.b.genset,model:c.b.model,power:kw(c.b),freq:c.b.freq,other:c.b.other,kind:c.b.kind,sheetGenset:c.b.sheetGenset},o:c.o&&{genset:c.o.genset,model:c.o.model,power:kw(c.o),freq:c.o.freq,other:c.o.other,kind:c.o.kind,sheetGenset:c.o.sheetGenset}}))));
