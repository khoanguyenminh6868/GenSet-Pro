import fs from "node:fs"; import path from "node:path";
const [, , WT, ID] = process.argv;
const w = {}; for (const f of ["conversions.js","catalog.js","spec-norm.js"]) new Function("window","module",fs.readFileSync(path.join(WT,"web",f),"utf8"))(w,undefined);
const S = JSON.parse(fs.readFileSync(path.join(WT,"suppliers/cn",ID+".json"),"utf8"));
const R = w.GenbidCatalog.fromSupplier(S, []);
const newer = R.filter((o)=>o.n>=5001), older = R.filter((o)=>o.n<5001);
const k = (o)=>`${o.genset}|${o.freq ?? ""}`, ke=(o)=>`${o.genset}|${o.freq ?? ""}|${o.model}`;
const ns = new Set(newer.map(k)), nse = new Set(newer.map(ke));
const d1 = older.filter((o)=>ns.has(k(o))), d2 = older.filter((o)=>nse.has(ke(o)));
// khoá khác nhau về tần số null
const nsAny = new Set(newer.map((o)=>o.genset)); const d3 = older.filter((o)=>nsAny.has(o.genset));
console.log(ID,"cũ còn lại",older.length,"mới",newer.length,"| trùng genset+Hz",d1.length,"| trùng genset+Hz+động cơ",d2.length,"| trùng tên genset (mọi Hz)",d3.length);
console.log(d3.slice(0,6).map((o)=>`n${o.n} ${o.genset} ${o.freq} ${o.model} prime ${JSON.stringify(o.power?.prime)}`).join("\n"));
