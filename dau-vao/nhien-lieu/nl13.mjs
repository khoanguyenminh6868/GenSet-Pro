import fs from "node:fs"; import { S, CAT } from "./lib.mjs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const B=rd("out/nl-bang-ban-ghi.tsv"); const bt=new Map(B.map(r=>[`${r.ncc}|${r.n}|${r.ti}`,r]));
for(const o of ["O1","O2","O4"]){ const x=B.filter(r=>r[o]==="1"); const m=new Map(); for(const r of x){ const e=m.get(r.ncc)||{t:0,b:0}; e.t++; e.b+=+r.nrec; m.set(r.ncc,e);} console.log(o,[...m].sort((a,b)=>b[1].b-a[1].b).slice(0,12).map(([k,e])=>`${k} ${e.t}/${e.b}`).join("; ")); }
const keys=new Set(rd("out/nl-to-hang-cot.tsv").filter(o=>o.khoa&&/diesel/i.test(o.gia_tri)).map(o=>o.khoa));
let uses=0, inO1=0, gasT=0, hasFuel=0; const nccs=new Set(); const tabs=new Set(); const union=new Set();
for(const s of S){ if(s.status==="incomplete"||s.role==="controller_maker") continue; for(const o of CAT.fromSupplier(s,[])){ if(o.kind!=="engine"||!o.model||!keys.has(CAT.keyOf(o.model))) continue; uses++; nccs.add(s.id); const t=`${s.id}|${o.n}|${o.table}`; tabs.add(t); const r=bt.get(t); if(r&&r.O1==="1") inO1++; if(r&&+r.gasSign) gasT++; if(o.fuel) hasFuel++; } }
console.log("khoá volvo diesel/HVO",keys.size,"uses engine (fromSupplier)",uses,"NCC",nccs.size,"bảng",tabs.size,"đã nằm trong bảng O1",inO1,"ở bảng có dấu khí/xăng",gasT,"đã có fuel",hasFuel);
