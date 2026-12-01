import fs from "node:fs"; import { pathToFileURL } from "node:url";
import "./lib.mjs";
const B = await import(pathToFileURL("/home/user/GenSet-Pro/suppliers/config-bot.mjs").href); const BP = globalThis.GenbidBidprice;
const j=JSON.parse(fs.readFileSync("/tmp/claude-0/dp/dau-vao/cyl-ky/bidhist-snap.json","utf8")); const keep={}; let nd=0;
for(const [id,x] of Object.entries(j.docs)){ const d=x.d; if(!(d&&BP.isGensetName(d.bidName)&&BP.bidKind(d.bidName)==="supply"&&d.config?.text)) continue; const f=B.hintsOf(d.config.text,"",null).fuel; if(f===null) keep[id]=x; else if(f==="diesel" && nd<25 && (Object.keys(j.docs).indexOf(id)%36===0)){ keep[id]=x; nd++; } }
console.log(Object.keys(keep).length,nd); fs.writeFileSync("out/bidhist-diesel-hon.json",JSON.stringify({fetchedAt:"snap",docs:keep}));
