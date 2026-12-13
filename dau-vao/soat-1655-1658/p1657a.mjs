import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const W="/tmp/claude-0/s/888779305525/scratchpad/w1657";
await import(pathToFileURL(W+"/web/catalog.js").href);
const C=globalThis.GenbidCatalog;
const sd=await import(pathToFileURL("/tmp/claude-0/s/888779305525/scratchpad/wbase7d/suppliers/sheet-datasheets.mjs").href);
const links=fs.readFileSync("gfe/pdf-dot-4/links/gfe-power.tsv","utf8").split("\n").filter(Boolean).map(l=>l.split("\t")).filter(x=>x[1]==="to-may").map(x=>x[0]);
const groups=new Map(); let read=0, nosheet=[];
for(const url of links){
  let d; try{ d=await sd.sheetText(url,"gfe/pdf-dot-4/text/gfe-power"); }catch(e){ nosheet.push(url+" "+e.message.slice(0,50)); continue; }
  read++;
  const o=C.sheetPick("gfe-power",d.text.split("\n"));
  if(!o||!o.genset||!o.engine||o.rows.length<3){ nosheet.push(url+" noSheet"); continue; }
  const k=C.gensetKeyOf(o.genset)+"|"+C.keyOf(o.engine);
  if(!groups.has(k)) groups.set(k,[]);
  groups.get(k).push({url:decodeURIComponent(url.split("/").pop()),o});
}
console.log("links",links.length,"read",read,"not sheet/failed",nosheet.length,"groups",groups.size,"groups>=2",[...groups.values()].filter(g=>g.length>1).length);
fs.writeFileSync("gfe-groups.json",JSON.stringify([...groups].map(([k,g])=>({k,items:g.map(x=>({url:x.url,o:x.o}))}))));
console.log(nosheet.slice(0,5));
