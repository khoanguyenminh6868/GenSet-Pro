import fs from "node:fs";
import { pathToFileURL } from "node:url";
import crypto from "node:crypto";
const W="/tmp/claude-0/s/888779305525/scratchpad/w1656";
await import(pathToFileURL(W+"/web/catalog.js").href);
const C=globalThis.GenbidCatalog;
const links=fs.readFileSync("fdk/pdf-dot-1/links/fdk-energy.tsv","utf8").split("\n").filter(Boolean).map(l=>l.split("\t")).filter(x=>x[1]==="to-may").map(x=>x[0]);
const up=(u)=>u.match(/^https:\/\/fdkenergy\.com\/wp-content\/uploads\/(2021|2026)\/\d\d\/(.+?)(?:-1)?\.pdf$/);
const by=new Map();
for(const u of links){ const m=up(u); if(!m) continue; const k=m[2]; if(!by.has(k)) by.set(k,[]); by.get(k).push({y:m[1],u}); }
const pairs=[...by].filter(([k,l])=>l.length>=2);
console.log("fdkenergy names with >=2 links",pairs.length, "of which one 2021 + one 2026:",pairs.filter(([k,l])=>l.length===2&&new Set(l.map(x=>x.y)).size===2).length, "other shapes:",pairs.filter(([k,l])=>!(l.length===2&&new Set(l.map(x=>x.y)).size===2)).map(([k,l])=>k+":"+l.map(x=>x.y).join("/")));
const txt=(u)=>{ const f=decodeURIComponent(new URL(u).pathname.split("/").pop()).replace(/\.pdf$/i,""); const h=crypto.createHash("sha1").update(u).digest("hex").slice(0,8); for(const p of [`fdk/pdf-dot-1/text/fdk-energy/${f}__${h}.txt`,`fdk/pdf-dot-1/text/fdk-energy/${f}.txt`]) if(fs.existsSync(p)) return fs.readFileSync(p,"utf8"); return null; };
const out=["ten\tn_2026\tgenset2021\tengine2021\tgenset2026\tengine2026\tfreq21\tfreq26\tpower21\tpower26\tcung_to_may_dong_co"]; let bad=0;
const pwr=(o)=>JSON.stringify(o.power);
for(const [k,l] of pairs.filter(([k,l])=>l.length===2&&new Set(l.map(x=>x.y)).size===2)){
  const a=l.find(x=>x.y==="2021"), b=l.find(x=>x.y==="2026"); const ta=txt(a.u), tb=txt(b.u);
  const oa=ta&&C.sheetPick("fdk-energy",ta.split("\n")), ob=tb&&C.sheetPick("fdk-energy",tb.split("\n"));
  const same=oa&&ob&&C.gensetKeyOf(oa.genset)===C.gensetKeyOf(ob.genset)&&C.keyOf(oa.engine)===C.keyOf(ob.engine);
  if(!same) bad++;
  out.push([k,"",oa?.genset,oa?.engine,ob?.genset,ob?.engine,oa?.freq,ob?.freq,oa&&pwr(oa),ob&&pwr(ob),same?"cùng":"KHÁC"].join("\t"));
}
fs.writeFileSync("p1656-pairs2021.tsv",out.join("\n")); console.log("pairs 2021↔2026:",out.length-1,"không cùng tổ máy+động cơ:",bad);
for(const r of out.slice(1)) { const f=r.split("\t"); if(f[10]!=="cùng"||f[8]!==f[9]||f[6]!==f[7]) console.log(r.slice(0,300)); }
