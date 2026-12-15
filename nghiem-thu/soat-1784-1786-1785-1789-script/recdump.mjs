import fs from "node:fs"; import path from "node:path";
const [, , wt, id, a, b] = process.argv;
const w = {}; for (const f of ["conversions.js","catalog.js","spec-norm.js"]) new Function("window","module",fs.readFileSync(path.join(wt,"web",f),"utf8"))(w,undefined);
globalThis.GenbidCatalog = w.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt,"suppliers","cn",id+".json"),"utf8"));
const recs = w.GenbidCatalog.fromSupplier(S, []).filter((o)=>(!a||+o.n>=+a)&&(!b||+o.n<=+b));
for (const o of recs.slice(0, +(process.env.N||3))) console.log(JSON.stringify(o).slice(0,1500));
console.error(recs.length);
