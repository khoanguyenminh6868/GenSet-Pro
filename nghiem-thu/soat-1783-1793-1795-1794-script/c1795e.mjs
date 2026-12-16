import fs from "node:fs";
const L=fs.readFileSync("data/pdf/pdf-dot-3/text/senci/202504287584.txt","utf8").split("\n");
const R=JSON.parse(fs.readFileSync("out/rec-senci-p1795.json","utf8")).filter(x=>x.u.n===5001);
const raw=JSON.parse(fs.readFileSync("out/senci-raw-rows.json","utf8"));
const norm=s=>String(s).replace(/\s+/g,"").toUpperCase();
const used=[];for(const x of R){const r=raw.find(r=>r.c.length===11&&norm(r.c[0])===norm(x.u.genset)&&norm(r.c[4])===norm(x.model));if(r)used.push(r.i+1);}
const near=(n)=>used.some(u=>Math.abs(u-n)<=25);
const have=new Set(R.map(x=>norm(x.u.genset)+"|"+norm(x.model)));
const rows=[];
L.forEach((l,i)=>{const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/);
  if(/^SC\d+[A-Z]*$/.test(c[0])){ if(c.length===10) rows.push([i+1,"","","(10 ô: thiếu ô xi lanh) "+c.join(" | "),near(i+1)?"trang đã đọc":"trang không đọc"].join("\t")); return;}
  const j=c.findIndex((x,k)=>k>0&&/^SC\d+[A-Z]*$/.test(x)); if(j<1) return;
  const r=c.slice(j); if(r.length!==11) return;
  const k=norm(r[0])+"|"+norm(r[4]); if(have.has(k)) return;
  rows.push([i+1,c.slice(0,j).join(" / ").slice(0,60),"",r.join(" | "),near(i+1)?"trang đã đọc":"trang không đọc"].join("\t"));});
fs.writeFileSync("out/senci-dong-bo-nhan-dinh.tsv","dòng .txt\tnhãn / chữ dính đầu dòng\t\tdòng PDF (11 ô)\ttrang\n"+rows.join("\n")+"\n");
const read=rows.filter(r=>r.endsWith("trang đã đọc"));console.log("tổng",rows.length,"trên trang đã đọc",read.length);
for(const r of read)console.log(r.split("\t").slice(0,1).concat(r.split("\t")[3]).join(" | ").slice(0,140));
