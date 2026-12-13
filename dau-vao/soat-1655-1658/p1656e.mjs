import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1656"), B = await load("wb1656");
const rn = N.records(), rb = B.records();
const ns=[1020,1021,1022,1027,1035,1037,1038,1050,1051,1052,1059,1067,1072,1073,1075,1076,1116,1117,1118,1119,1120,1122];
const pw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k[0]}${o.power[k].kVA??"·"}/${o.power[k].kW??"·"}`:"").filter(Boolean).join(" ");
const norm=(v)=>String(v).toLowerCase().replace(/\s+/g,"");
const lines=[]; let lostTot=0,addTot=0,chgTot=0;
const tsv=["n\tkind\tmodel\tloai\tkey\tcu\tmoi"];
for(const n of ns){
  const a=[...rb.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n);
  const b=[...rn.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n);
  // all keyed values per (kind): model
  const mk=(l)=>{const m=new Map(); for(const o of l){ const base=o.kind+"|"+o.model; (o.specs||[]).forEach((s)=>{const k=base+"|"+s.key; if(!m.has(k)) m.set(k,[]); m.get(k).push(s.value+(s.build?`@${s.build}`:""));}); const pk=base+"|POWER"; m.set(pk,[pw(o)+" f"+o.freq]); m.set(base+"|genset",[o.genset||""]); m.set(base+"|other",[o.other||""]); for(const mm of o.makes||[]) {const k=base+"|make:"+mm.name; m.set(k,[mm.name]);} } return m;};
  const ma=mk(a), mb=mk(b);
  let lost=0,add=0,chg=0;
  const kinds=new Set([...a.map(o=>o.kind+"|"+o.model),...b.map(o=>o.kind+"|"+o.model)]);
  for(const [k,va] of ma){ const vb=mb.get(k); const [kind,model,key]=k.split("|"); if(!vb){ lost++; tsv.push([n,kind,model,"MẤT",key,va.join(" ; "),""].join("\t")); } else if (va.map(norm).join("|")!==vb.map(norm).join("|")){ chg++; tsv.push([n,kind,model,"ĐỔI",key,va.join(" ; "),vb.join(" ; ")].join("\t")); } }
  for(const [k,vb] of mb){ if(!ma.has(k)){ add++; const [kind,model,key]=k.split("|"); tsv.push([n,kind,model,"THÊM",key,"",vb.join(" ; ")].join("\t")); } }
  lines.push(`n${n} base ${a.length} rec new ${b.length} rec | mất ${lost} đổi ${chg} thêm ${add}`);
  lostTot+=lost;addTot+=add;chgTot+=chg;
}
console.log(lines.join("\n")); console.log({lostTot,chgTot,addTot});
fs.writeFileSync("p1656-22.tsv",tsv.join("\n"));
