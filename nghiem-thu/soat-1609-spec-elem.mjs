import path from "node:path"; import { pathToFileURL } from "node:url";
const [A,B]=process.argv.slice(2).map(x=>path.resolve(x));
const load=async d=>{const {loadSide}=await import(pathToFileURL(path.join(d,"suppliers/spec-diff.mjs")).href);const s=loadSide(d);return s.C.fromSupplier(s.S.find(x=>x.id==="winco"));};
const a=await load(A),b=await load(B);
const k=r=>[r.n,r.kind,r.model,r.genset||"",r.line||""].join("|"), cj=JSON.stringify;
const mb=new Map(b.map(r=>[k(r),r]));let nChg=0,nSame=0,miss=0;const out={};
for(const r of a){const q=mb.get(k(r));if(!q){miss++;console.log("MISS",k(r));continue}
 const fs=new Set([...Object.keys(r),...Object.keys(q)]);let ch=false;
 for(const f of fs){ if(f==="row"||f==="specs")continue; if(cj(r[f])!==cj(q[f])){ch=true;console.log("FIELD",r.n,r.model,r.genset,f,cj(r[f]),"=>",cj(q[f]));}}
 const sa=new Set((r.specs||[]).map(cj)),sb=new Set((q.specs||[]).map(cj));
 for(const x of sa)if(!sb.has(x)){ch=true;console.log("SPEC-",r.n,r.model,r.genset,(r.line||"").slice(0,30),x)}
 for(const x of sb)if(!sa.has(x)){ch=true;console.log("SPEC+",r.n,r.model,r.genset,(r.line||"").slice(0,30),x)}
 if(ch)nChg++;else nSame++;}
console.log({a:a.length,b:b.length,nChg,nSame,miss});
