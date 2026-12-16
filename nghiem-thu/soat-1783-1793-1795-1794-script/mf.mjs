// modelFacts của cây: ghi JSON (Map → mảng) để so main ↔ main+PR
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const [W,OUT]=process.argv.slice(2);
process.env.GENBID_SPEC_NORM="1";
const B=await import(pathToFileURL(path.resolve(W,"suppliers/config-bot.mjs")).href);
const CAT=globalThis.GenbidCatalog;
const dir=path.join(W,"suppliers/cn");
const sups=fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"))).filter(d=>d.status!=="incomplete");
const cat=CAT.build(sups);
const facts=B.modelFacts(cat,sups);
const ser=(k,v)=>v instanceof Map?{__map:[...v.entries()]}:v instanceof Set?{__set:[...v]}:v;
const j=JSON.stringify(facts,ser);
fs.writeFileSync(OUT,j);
console.log(Object.keys(facts),j.length);
