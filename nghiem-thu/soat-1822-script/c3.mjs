import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const D="/tmp/claude-0/s/278245308256/scratchpad";
const load=async(w)=>{ // fresh module per tree via vm-less approach: separate process
};
const w=process.argv[2];
for (const f of ["conversions.js","catalog.js"]) await import(pathToFileURL(path.join(w,"web",f)).href);
const C=globalThis.GenbidCatalog;
const S=JSON.parse(fs.readFileSync(path.join(w,"suppliers/cn/genmac.json"),"utf8"));
const recs=C.fromSupplier(S);
fs.writeFileSync(process.argv[3],JSON.stringify(recs.map(o=>({...o}))));
console.log(recs.length);
