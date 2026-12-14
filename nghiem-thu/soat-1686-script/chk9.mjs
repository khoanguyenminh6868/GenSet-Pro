import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [A,B]=process.argv.slice(2);
await import(pathToFileURL(path.join(B,"web","catalog.js")).href);
const C=globalThis.GenbidCatalog;
const L=(wt)=>JSON.parse(fs.readFileSync(path.join(wt,"suppliers/cn/koten-power.json"),"utf8"));
const ra=C.fromSupplier(L(A)).filter(o=>o.kind==="engine"&&o.genset), rb=C.fromSupplier(L(B)).filter(o=>o.kind==="engine"&&o.genset);
const nk=(s)=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/DS(?=\d*$)/,"D5");
const nkm=(s)=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const out=[];
for(const o of rb.filter(x=>x.n>=4016&&x.n<=4024)){
  const same=ra.filter(x=>nk(x.genset)===nk(o.genset)||nk(x.genset).replace(/[SO]/g,m=>m==="S"?"5":"0")===nk(o.genset).replace(/[SO]/g,m=>m==="S"?"5":"0"));
  const kv=o.power?.prime?.kVA, pw=JSON.stringify(o.power);
  const sameKva=ra.filter(x=>x.power?.prime?.kVA===kv&&x.freq===o.freq&&nk(x.genset).replace(/\d+/g,"#")===nk(o.genset).replace(/\d+/g,"#"));
  out.push([o.n,o.genset,o.model,o.freq,pw,"| cùng tên mã:",same.map(x=>`n${x.n} ${x.genset} ${x.model} ${JSON.stringify(x.power)}`).join(" ;; ")||"-","| cùng dải/kVA/tần số:",sameKva.length].join(" "));
}
console.log(out.join("\n"));
