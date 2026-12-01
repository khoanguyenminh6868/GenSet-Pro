import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import "./lib.mjs";
const B = await import(pathToFileURL("/home/user/GenSet-Pro/suppliers/config-bot.mjs").href);
const BP = globalThis.GenbidBidprice;
const j=JSON.parse(fs.readFileSync("/tmp/claude-0/dp/dau-vao/cyl-ky/bidhist-snap.json","utf8"));
const docs=j.docs; const m=new Map(); const keep={}; let tot=0;
for(const [id,x] of Object.entries(docs)){ const d=x.d; if(!(d&&BP.isGensetName(d.bidName)&&BP.bidKind(d.bidName)==="supply"&&d.config?.text)) continue; tot++;
  const f=B.hintsOf(d.config.text,"",null).fuel; m.set(f,(m.get(f)||0)+1); if(f==="gas"||f==="gasoline"){ keep[id]=x; } }
console.log("gói",tot,m, "giữ",Object.keys(keep).length);
fs.writeFileSync("/tmp/claude-0/sp/out/bidhist-khi-xang.json",JSON.stringify({fetchedAt:"snap",docs:keep}));
