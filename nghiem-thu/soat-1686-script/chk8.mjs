import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [A,B]=process.argv.slice(2);
await import(pathToFileURL(path.join(B,"web","catalog.js")).href);
const C=globalThis.GenbidCatalog;
const L=(wt)=>JSON.parse(fs.readFileSync(path.join(wt,"suppliers/cn/koten-power.json"),"utf8"));
const ra=C.fromSupplier(L(A)), rb=C.fromSupplier(L(B));
const id=(o)=>[o.kind,o.genset,o.model,o.freq,JSON.stringify(o.power),o.n].join("|");
const ma=new Map(); for(const o of ra){ma.set(id(o),(ma.get(id(o))||[]).concat(o));}
const sk=(o)=>new Map((o.specs||[]).map(s=>[s.key,JSON.stringify(s)]));
let pair=0,addKeys={},bad=[],unmatched=0, nochange=0;
const oldN=new Set([4003,4004,4005,4006,4007,4008,4013]);
for(const o of rb){ if(!oldN.has(o.n)) continue; const c=ma.get(id(o)); if(!c||c.length!==1){unmatched++; continue;} const p=c[0]; pair++;
 const sa=sk(p), sb=sk(o);
 for(const [k,v] of sa){ if(sb.get(k)!==v) bad.push(`${o.n} ${o.genset} ${k}: ${v} → ${sb.get(k)}`); }
 let any=false; for(const [k] of sb){ if(!sa.has(k)){addKeys[k]=(addKeys[k]||0)+1; any=true;} }
 if(!any) nochange++;
 for(const f of ["power","freq","model","genset","makes","other","kind","lines","own","sheet","sheetParts","column","encSpecs"]) if(JSON.stringify(p[f])!==JSON.stringify(o[f])) bad.push(`${o.n} ${o.genset} trường ${f} đổi`);
}
console.log({pair,unmatched,nochange,addKeys,bad:bad.length}); console.log(bad.slice(0,20).join("\n"));
// ô thêm có kiểu đúng không: cyl số / disp số / gov chữ
const typeBad=[]; for(const o of rb){ if(!oldN.has(o.n)&&!(o.n>=4016&&o.n<=4024)) continue; for(const s of o.specs||[]){ if(s.key==="cyl"&&!/^(V?\d+)$/.test(String(s.value))) typeBad.push([o.n,o.genset,s.key,s.value].join(" ")); if(s.key==="disp"&&!/^\d+(\.\d+)?$/.test(String(s.value))) typeBad.push([o.n,o.genset,s.key,s.value].join(" ")); } }
console.log("kiểu ô lạ:",typeBad.length,typeBad.slice(0,5));
// mã động cơ & hãng của 35 dòng mới: make, other
for(const o of rb.filter(x=>x.n>=4016&&x.n<=4024).slice(0,3)) console.log(JSON.stringify({n:o.n,genset:o.genset,model:o.model,makes:o.makes,other:o.other,specs:o.specs}).slice(0,400));
