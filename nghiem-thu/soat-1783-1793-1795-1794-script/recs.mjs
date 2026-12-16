// node recs.mjs <tree> <supplierId> <out.json> : mọi "use" của NCC trong catalog (engines + alternators + gensets) kèm khoá thực thể
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const [W,SUP,OUT]=process.argv.slice(2);
process.env.GENBID_SPEC_NORM="1";
await import(pathToFileURL(path.join(W,"suppliers/config-bot.mjs")).href);
const CAT=globalThis.GenbidCatalog;
const dir=path.join(W,"suppliers/cn");
const sups=fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"))).filter(d=>d.status!=="incomplete");
const full=CAT.build(sups);
const out=[];
for(const kind of ["engines","alternators","gensets","controllers"])for(const e of full[kind]||[])for(const u of e.uses||[])if(u.supplierId===SUP)out.push({kind,key:e.key,model:e.model,u});
fs.writeFileSync(OUT,JSON.stringify(out));
console.error(out.length,"uses");
console.log(JSON.stringify(out.find(x=>x.kind==="engines"),null,1).slice(0,2200));
