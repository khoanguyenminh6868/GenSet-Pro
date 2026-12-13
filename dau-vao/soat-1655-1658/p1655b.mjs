import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1655");
const rn = N.records();
const ns={"repower-gas":[1002,1003,1004,1005],"jichai-huanneng":[1001,1002,1003]};
const sq=(x)=>String(x).replace(/\s+/g,"").toLowerCase();
for (const [id,l] of Object.entries(ns)) for (const o of rn.values()) { if(o.supplierId!==id||!l.includes(o.n)) continue;
 const src=fs.readFileSync(`w1655/suppliers/sources/${id}/${o.n}.md`,"utf8").split("\n").slice(4).map(x=>x.trim());
 const S=src.map(sq); const joined=S.join("");
 const miss=[];
 for (const s of o.specs){ const v=sq(s.value), lab=sq(s.label); const line=S.findIndex((t)=>t.includes(v)&&t.includes(lab.slice(0,Math.min(8,lab.length)))); if(line<0){ const any=joined.includes(v); miss.push(s.key+" ["+s.value+"] "+(any?"(value elsewhere)":"(NOT IN TEXT)")); } }
 const chk=(name,val)=>{ if(val!=null && !joined.includes(sq(val))) miss.push(name+" ["+val+"] NOT IN TEXT"); };
 chk("genset",o.genset); chk("engine",o.model); 
 const pk=o.power&&Object.values(o.power)[0]; if(pk){ if(pk.kW!=null) chk("kW",pk.kW); if(pk.kVA!=null) chk("kVA",pk.kVA);} 
 console.log(id,o.n,o.genset,"- not found:",miss.length?miss.join(" ; "):"none");
}
