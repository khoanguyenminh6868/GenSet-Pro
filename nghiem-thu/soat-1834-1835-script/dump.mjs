import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const w=process.argv[2], outDir=process.argv[3]; fs.mkdirSync(outDir,{recursive:true});
for (const f of ["conversions.js","catalog.js"]) await import(pathToFileURL(path.join(w,"web",f)).href);
const C=globalThis.GenbidCatalog; const dir=path.join(w,"suppliers/cn"); let n=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort()){const s=JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));if(!s.sources)continue;
 let r; try{r=C.fromSupplier(s)}catch(e){r=[{ERR:e.message}]}
 fs.writeFileSync(path.join(outDir,f), JSON.stringify(r)); n+=r.length}
console.log("records",n);
