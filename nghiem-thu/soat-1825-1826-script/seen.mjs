import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const R="/tmp/claude-0/s/619933844032/scratchpad";
const t=process.argv[2];
await import(pathToFileURL(R+"/"+t+"/web/conversions.js").href);
await import(pathToFileURL(R+"/"+t+"/web/catalog-instr.js").href);
const C=globalThis.GenbidCatalog; const dir=R+"/"+t+"/suppliers/cn";
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".json"))){const s=JSON.parse(fs.readFileSync(dir+"/"+f,"utf8"));if(!s.sources)continue; try{C.fromSupplier(s)}catch(e){}}
fs.writeFileSync(R+"/out/seen-"+t+".json",JSON.stringify([...globalThis.__IC])); console.log(t,globalThis.__IC.size);
