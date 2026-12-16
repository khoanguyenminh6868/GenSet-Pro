import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import {pathToFileURL} from "node:url";
const w=process.argv[2];
for (const f of ["conversions.js","catalog.js"]) await import(pathToFileURL(path.join(w,"web",f)).href);
const C=globalThis.GenbidCatalog;const out={};
const dir=path.join(w,"suppliers/cn");
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort()){const s=JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));if(!s.sources)continue;
 try{const r=C.fromSupplier(s);out[f]=crypto.createHash("sha1").update(JSON.stringify(r)).digest("hex")+":"+r.length}catch(e){out[f]="ERR "+e.message}}
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(Object.keys(out).length);
