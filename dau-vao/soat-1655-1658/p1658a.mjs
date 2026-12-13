import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1658"), B = await load("wb1658");
const rn = N.records(), rb = B.records();
const urlOf=(side,n)=>{const s=side.S.find(x=>x.id==="maverick-generators"); return (s.sources||[]).find(x=>x.n===n)?.url;};
const pairs=[]; for(let i=1;i<=7;i++){ const u=urlOf(B,2000+i), v=urlOf(N,1000+i); pairs.push([2000+i,1000+i,u,v,u===v]); }
console.log(pairs.map(p=>p.join(" ")).join("\n"));
const norm=(v)=>String(v).toLowerCase().replace(/\s+/g,"");
const pw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k}:${o.power[k].kVA??"·"}kVA/${o.power[k].kW??"·"}kW`:"");
const tsv=["cu_n\tmoi_n\tloai\tkhoa\tcu\tmoi"];
for(const [a,b] of pairs){
  const ra=[...rb.values()].filter(o=>o.supplierId==="maverick-generators"&&o.n===a), rbn=[...rn.values()].filter(o=>o.supplierId==="maverick-generators"&&o.n===b);
  const bag=(l)=>{const m=new Map(); const add=(k,v)=>{ if(v===""||v==null) return; if(!m.has(k)) m.set(k,new Set()); m.get(k).add(norm(v));}; for(const o of l){ for(const s of o.specs||[]) add(s.key,s.value); for(const p of pw(o)) if(p) add("POWER."+p.split(":")[0],p.split(":")[1]); add("freq",o.freq); for(const mm of o.makes||[]) add("make",mm.name); add("engine."+o.kind,o.model); add("genset",o.genset); add("other",o.other); add("fuel",o.fuel);} return m;};
  const A=bag(ra), Bg=bag(rbn);
  console.log(`n${a}→n${b}: cũ ${ra.length} bản ghi [${ra.map(o=>o.kind+":"+o.model+" g="+o.genset).join("; ")}] mới ${rbn.length} [${rbn.map(o=>o.kind+":"+o.model+" g="+o.genset).join("; ")}]`);
  for(const k of new Set([...A.keys(),...Bg.keys()])){ const x=[...(A.get(k)||[])], y=[...(Bg.get(k)||[])]; const lost=x.filter(v=>!y.includes(v)), add=y.filter(v=>!x.includes(v)); if(lost.length||add.length) tsv.push([a,b,lost.length&&add.length?"ĐỔI":lost.length?"MẤT":"THÊM",k,lost.join(";"),add.join(";")].join("\t")); }
}
fs.writeFileSync("p1658-cells.tsv",tsv.join("\n")); console.log(tsv.slice(1).join("\n"));
