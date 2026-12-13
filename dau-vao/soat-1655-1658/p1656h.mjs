import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1656"), B = await load("wb1656");
const rn=N.records(), rb=B.records();
const ns=[1020,1021,1022,1027,1035,1037,1038,1050,1051,1052,1059,1067,1072,1073,1075,1076,1116,1117,1118,1119,1120,1122];
const sq=(x)=>String(x).replace(/\s+/g,"").toLowerCase();
let miss=0,tot=0; const lostRated=[];
for(const n of ns){
  const src=fs.readFileSync(`w1656/suppliers/sources/fdk-energy/${n}.md`,"utf8").split("\n").slice(4).map(x=>x.trim()); const S=src.map(sq), J=S.join("");
  const srcOld=fs.readFileSync(`wb1656/suppliers/sources/fdk-energy/${n}.md`,"utf8");
  for(const o of [...rn.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n)){
    for(const s of o.specs){ tot++; const v=sq(s.value); const ok=S.some(t=>t.includes(v)&&t.includes(sq(s.label).slice(0,6))); if(!ok){ miss++; console.log("n"+n,s.key,"["+s.label+"] ["+s.value+"]",J.includes(v)?"(value elsewhere)":"NOT IN TEXT"); } }
    const pk=o.power&&Object.values(o.power); for(const p of pk||[]){ for(const v of [p.kW,p.kVA]) if(v!=null&&!J.includes(sq(v))) console.log("n"+n,"POWER",JSON.stringify(o.power),"NOT IN TEXT",v); }
  }
  for(const o of [...rb.values()].filter(o=>o.supplierId==="fdk-energy"&&o.n===n&&o.kind==="engine")){ if(o.power?.rated) lostRated.push(n+" rated "+JSON.stringify(o.power.rated)); }
  // same text? 
  const newTxt=fs.readFileSync(`w1656/suppliers/sources/fdk-energy/${n}.md`,"utf8");
  if(newTxt.split("\n").slice(4).join("\n")!==srcOld.split("\n").slice(4).join("\n")) console.log("n"+n,"TEXT NGUỒN KHÁC giữa base và PR");
}
console.log("spec checked",tot,"not found",miss); console.log(lostRated.join("; "));
