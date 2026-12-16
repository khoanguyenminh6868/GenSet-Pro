import fs from "node:fs";
const L=fs.readFileSync("data/pdf/pdf-dot-3/text/senci/202504287584.txt","utf8").split("\n");
const R=JSON.parse(fs.readFileSync("out/rec-senci-p1795.json","utf8"));
const norm=s=>String(s).replace(/\s+/g,"").toUpperCase();
const have=new Set(R.filter(x=>x.u.n===5001).map(x=>norm(x.u.genset)+"|"+norm(x.model)));
L.forEach((l,i)=>{const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/); if(/^S[A-Z]?\d+[A-Z0-9]*$/.test(c[0])) return; const j=c.findIndex((x,k)=>k>0&&/^SC\d+[A-Z]*$/.test(x)); if(j<1) return; const r=c.slice(j); const k=norm(r[0])+"|"+norm(r[4]||""); console.log(i+1,"nhãn:",c.slice(0,j).join("/").slice(0,40),"|",r.slice(0,8).join(" | ").slice(0,120),"| có bản ghi:",have.has(k), "| số ô", r.length);});
