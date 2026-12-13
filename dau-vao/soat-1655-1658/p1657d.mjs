import fs from "node:fs";
import { pathToFileURL } from "node:url";
const W="/tmp/claude-0/s/888779305525/scratchpad/w1657";
await import(pathToFileURL(W+"/web/catalog.js").href);
const C=globalThis.GenbidCatalog;
const sd=await import(pathToFileURL("/tmp/claude-0/s/888779305525/scratchpad/wbase7d/suppliers/sheet-datasheets.mjs").href);
const all=fs.readFileSync("gfe/pdf-dot-4/links/gfe-power.tsv","utf8").split("\n").filter(Boolean).map(l=>l.split("\t")[0]);
const T=fs.readFileSync("pdf4c.tsv","utf8").split("\n").map(l=>l.split("\t")).filter(x=>x[0]==="gfe-nap-mot"||x[0]==="gfe-khac-so");
const spOf=(s)=>`${s.key}|${s.build||""}|${s.value}|${s.unitCell||""}`;
const comp=(o)=>({power:JSON.stringify(o.power??null),freq:String(o.freq??""),brand:o.brand??"",engine:o.engine,alt:o.alt?JSON.stringify([o.alt.model,o.alt.brand,(o.alt.specs||[]).map(spOf).sort()]):"",ctl:o.ctl?String(o.ctl.value):"",specs:(o.specs||[]).map(spOf).sort(),enc:(o.encSpecs||[]).map(spOf).sort()});
const out=["kind\tgenset\tengine\tn_ban\ttac_gia\tkiem_doc_lap\tchi_tiet"]; let probs=[];
for(const t of T){
  const names=[...t[5].matchAll(/([^\s;|]+?\.pdf\?v=\d+\w*)/g)].map(m=>m[1]);
  const urls=[]; const miss=[];
  for(const nm of names){ const u=all.find(x=>x.endsWith("/"+nm)||decodeURIComponent(x).endsWith("/"+nm)||x.replace(/^.*\//,"")===nm); if(u) urls.push(u); else miss.push(nm); }
  const os=[]; for(const u of urls){ try{ const d=await sd.sheetText(u,"gfe/pdf-dot-4/text/gfe-power"); const o=C.sheetPick("gfe-power",d.text.split("\n")); if(o) os.push({u,o}); else miss.push("noSheet:"+u.slice(-40)); }catch(e){ miss.push("noText:"+u.slice(-40)); } }
  const cs=os.map(x=>comp(x.o)); const diff=[];
  if(cs.length>1) for(const f of Object.keys(cs[0])){ const vals=cs.map(c=>JSON.stringify(c[f])); if(new Set(vals).size>1){ if(f==="specs"||f==="enc"){ const all2=new Set(cs.flatMap(c=>c[f])); const d2=[...all2].filter(x=>!cs.every(c=>c[f].includes(x))); diff.push(f+": "+d2.map(x=>x.split("|").slice(0,1)+"="+x.split("|")[2]).join(", ")); } else diff.push(f+": "+cs.map(c=>c[f]).join(" ≠ ")); } }
  const verdictIndep=cs.length<2?"?(thiếu bản "+miss.length+")":diff.length?"KHÁC":"giống";
  out.push([t[0],t[3],t[4],names.length+"("+os.length+" đọc)",t[0]==="gfe-nap-mot"?"nạp một":"không nạp",verdictIndep,diff.join(" ; ")+(miss.length?" // thiếu: "+miss.join(","):"")].join("\t"));
  if((t[0]==="gfe-nap-mot"&&verdictIndep!=="giống")||(t[0]==="gfe-khac-so"&&verdictIndep!=="KHÁC")) probs.push(out[out.length-1]);
}
fs.writeFileSync("p1657-groups2.tsv",out.join("\n"));
console.log("rows",out.length-1,"problems",probs.length); console.log(probs.join("\n"));
