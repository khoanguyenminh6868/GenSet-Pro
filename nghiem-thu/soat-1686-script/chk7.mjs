import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [A,B]=process.argv.slice(2);
await import(pathToFileURL(path.join(B,"web","catalog.js")).href);
const C=globalThis.GenbidCatalog;
const L=(wt)=>JSON.parse(fs.readFileSync(path.join(wt,"suppliers/cn/koten-power.json"),"utf8"));
const ra=C.fromSupplier(L(A)), rb=C.fromSupplier(L(B));
console.log("records",ra.length,rb.length);
const keys=new Set(); for(const o of [...ra,...rb]) for(const k of Object.keys(o)) keys.add(k);
console.log([...keys].join(","));
// phân loại trường đổi giữa các bản ghi cùng (genset,model,freq)
const id=(o)=>[o.kind,o.genset,o.model,o.freq,o.make].join("|");
const ma=new Map(); for(const o of ra){const k=id(o);(ma.get(k)||ma.set(k,[]).get(k)).push(o);}
const diffFields=new Map(); let added=0, changedRec=0, same=0, multi=0;
const strip=(o)=>{const x={...o}; return x;};
for(const o of rb){const k=id(o); const c=ma.get(k);
 if(!c){added++; continue;}
 // chọn bản cũ giống nhất (ít trường khác nhất)
 let best=null,bd=null; for(const p of c){const d=[...keys].filter(f=>JSON.stringify(p[f])!==JSON.stringify(o[f])); if(!bd||d.length<bd.length){bd=d;best=p;}}
 if(bd.length===0){same++;} else {changedRec++; for(const f of bd) diffFields.set(f,(diffFields.get(f)||0)+1);}
}
console.log({added,changedRec,same}); console.log([...diffFields]);
