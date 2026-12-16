import fs from "node:fs";
const raw=JSON.parse(fs.readFileSync("out/senci-raw-rows.json","utf8"));
const R=JSON.parse(fs.readFileSync("out/rec-senci-p1795.json","utf8"));
const norm=s=>String(s).replace(/\s+/g,"").toUpperCase();
const have=new Set(R.filter(x=>x.u.n===5001).map(x=>norm(x.u.genset)+"|"+norm(x.model)));
const un=[];let c11=0;
for(const r of raw){ if(r.c.length===22||r.c.length===0)continue; c11++; const k=norm(r.c[0])+"|"+norm(r.c[4]); if(!have.has(k)) un.push([r.i+1,r.hz,r.series.replace(/\s+/g," ").slice(0,28),r.c.length,r.c.slice(0,7).join(" | ")]); }
console.log("hàng không-22-ô:",c11,"chưa có use:",un.length);
for(const u of un)console.log(u.join("\t"));
