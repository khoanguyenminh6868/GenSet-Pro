import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1656"), B = await load("wb1656");
const rn = N.records(), rb = B.records();
const ns=[1020,1021,1022,1027,1035,1037,1038,1050,1051,1052,1059,1067,1072,1073,1075,1076,1116,1117,1118,1119,1120,1122];
const norm=(v)=>String(v).toLowerCase().replace(/\s+/g,"").replace(/@(open|enclosed)$/,"");
const pw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k}:${o.power[k].kVA??"·"}/${o.power[k].kW??"·"}`:"").filter(Boolean);
const tsv=["n\tloai\tkey\tcu\tmoi"]; const tot={};
for(const n of ns){
  const bag=(l)=>{const m=new Map(); const add=(k,v)=>{const kk=k; if(!m.has(kk)) m.set(kk,new Set()); m.get(kk).add(norm(v));}; for(const o of l){ (o.specs||[]).forEach(s=>add(s.key,s.value)); for(const p of pw(o)) add("POWER."+p.split(":")[0], p.split(":")[1]); add("freq",o.freq); for(const mm of o.makes||[]) add("make:"+(mm.name),mm.name); add("engine",o.kind==="engine"?o.model:"") ; add("model."+o.kind,o.model); add("other",o.other||"");} return m;};
  const a=bag([...rb.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n)), b=bag([...rn.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n));
  for(const [k,va] of a){ const vb=b.get(k)||new Set(); const lost=[...va].filter(x=>!vb.has(x)); const add=[...vb].filter(x=>!va.has(x)); if(lost.length||add.length){ const typ=lost.length&&add.length?"ĐỔI":lost.length?"MẤT":"THÊM"; tsv.push([n,typ,k,lost.join(" ; "),add.join(" ; ")].join("\t")); tot[typ+" "+k]=(tot[typ+" "+k]||0)+1; } }
  for(const [k,vb] of b) if(!a.has(k)){ tsv.push([n,"THÊM",k,"",[...vb].join(" ; ")].join("\t")); tot["THÊM "+k]=(tot["THÊM "+k]||0)+1; }
}
fs.writeFileSync("p1656-22b.tsv",tsv.join("\n")); console.log(Object.entries(tot).sort().map(([k,v])=>v+" "+k).join("\n"));
