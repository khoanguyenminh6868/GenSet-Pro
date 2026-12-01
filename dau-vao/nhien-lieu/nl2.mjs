import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { S, CAT, REPO } from "./lib.mjs";
const STD = await import(pathToFileURL(path.join(REPO,"suppliers/spec-standard.mjs")).href);
const act=S.filter(s=>s.status!=="incomplete");
let tot=0; const byFuel=new Map(), byFrom=new Map(), byKind=new Map(), bySup=new Map(); const recs=[];
for(const s of act){ if(s.role==="controller_maker") continue;
  for(const o of [...CAT.fromSupplier(s,[]),...CAT.gensetsOf(s,[])]){ tot++; recs.push(o);
    const k=o.kind||"genset(gensetsOf)"; byKind.set(k,(byKind.get(k)||0)+1);
    if(o.fuel){ byFuel.set(o.fuel,(byFuel.get(o.fuel)||0)+1); byFrom.set(o.fuelFrom,(byFrom.get(o.fuelFrom)||0)+1); const e=bySup.get(s.id)||{}; const key=o.fuel+"/"+o.fuelFrom; e[key]=(e[key]||0)+1; bySup.set(s.id,e);} } }
console.log("bản ghi",tot,"có fuel",[...byFuel.values()].reduce((a,b)=>a+b,0),byFuel,byFrom,byKind);
console.log("theo NCC",[...bySup].map(([k,v])=>k+" "+JSON.stringify(v)).join("\n"));
const built=CAT.build(act);
const cnt=(arr)=>{let u=0,f=0;for(const e of arr)for(const x of e.uses){u++;if(x.fuel)f++}return [arr.length,u,f]};
console.log("build engines[keys,uses,uses có fuel]",cnt(built.engines),"alternators",cnt(built.alternators),"gensets",cnt(built.gensets));
const fk=new Map(); for(const e of [...built.engines,...built.gensets,...built.alternators]) { const s=new Set(e.uses.map(u=>u.fuel||"∅")); fk.set(e.constructor?.name+"",0); }
// engine keys có ít nhất 1 use có fuel
for (const [nm,arr] of [["engines",built.engines],["gensets",built.gensets]]) { let any=0,all=0,mixed=0; for(const e of arr){const v=e.uses.map(u=>u.fuel||"∅"); const has=v.filter(x=>x!=="∅").length; if(has) any++; if(has===v.length) all++; if(new Set(v).size>1&&has) mixed++;} console.log(nm,"khoá",arr.length,"có use ghi fuel",any,"mọi use ghi fuel",all,"hỗn",mixed); }
// bản chuẩn
const docs=STD.standardOf(S,{});
const st=STD.statsOf(docs); console.log("models",st.models,"genset.fuel",JSON.stringify(st.fields.genset.fuel),"genset.fuel_100",JSON.stringify(st.fields.genset.fuel_100));
const vals=new Map(); for(const d of docs){ if(d.part!=="genset") continue; for(const m of Object.values(d.models)){ for(const it of m.fields.fuel||[]) vals.set(it.value,(vals.get(it.value)||0)+1);} } console.log("giá trị fuel bản chuẩn",vals);
// Có trường nào khác liên quan: grep field ids
console.log(Object.keys(st.fields.engine).filter(k=>/fuel/.test(k)),Object.keys(st.fields.genset).filter(k=>/fuel/.test(k)),Object.keys(st.fields.alternator).filter(k=>/fuel/.test(k)));
fs.writeFileSync("out/records.json",JSON.stringify(recs.map(o=>({s:o.supplierId,n:o.n,t:o.table,r:o.row,k:o.kind,m:o.model,g:o.genset,f:o.fuel,ff:o.fuelFrom,fw:o.fuelWhy,line:(o.line||"").slice(0,160)}))));
