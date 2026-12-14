import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const R = process.argv[2], OUT = process.argv[3];
for (const f of ["conversions.js","catalog.js","spec-norm.js","spec-std.js"]) await import(pathToFileURL(path.join(R,"web",f)).href);
const dir = path.join(R,"suppliers","cn");
const list = fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"))).filter(s=>s&&s.status!=="incomplete");
const built = globalThis.GenbidCatalog.build(list);
const out=[]; const extraKeys={};
for (const e of built.engines) for (const u of e.uses) for (const sp of [...(u.specs||[]),...(u.encSpecs||[])]) if (sp.key==="engPower") { for (const k of Object.keys(sp)) extraKeys[k]=(extraKeys[k]||0)+1; out.push({k:e.key,s:u.supplierId,n:u.n,t:u.table??null,r:u.row??null,label:sp.label??"",value:sp.value,unitCell:sp.unitCell??null,unit:sp.unit??null, build:sp.build??null}); }
fs.writeFileSync(OUT, JSON.stringify(out)); console.log(out.length, extraKeys);
