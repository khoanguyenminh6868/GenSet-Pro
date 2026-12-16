import fs from "node:fs";
const P="data/pdf/pdf-dot-3/text/saonon/";
const ids={5001:"20190627034437862",5002:"20190627035137518",5003:"20190627035242674",5004:"20190627035317330",5005:"20190627042228893",5006:"20190627043433565",5007:"20190627043534034",5008:"20190627043645877"};
const pr=JSON.parse(fs.readFileSync("out/rec-saonon-p1793.json","utf8"));
const have=new Set(pr.filter(x=>x.u.n>=5001).map(x=>x.u.n+"|"+x.u.genset));
const rows=[];
for(const [n,id] of Object.entries(ids)){const L=fs.readFileSync(P+id+".txt","utf8").split("\n");
  L.forEach((l,i)=>{const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/); if(!/^\|\s*S\d+[A-Z0-9]*\s*\|\s*S\d+[A-Z0-9]*S\s*\|/.test(l)) return; if(c.length===16||c.length===32) return;
    rows.push([n,c[0],c.length,have.has(n+"|"+c[0])?"model có ở bản ghi (dòng khác)":"MODEL KHÔNG CÓ BẢN GHI",l.slice(0,150),(L[i+1]||"").slice(0,100),(L[i+2]||"").slice(0,100)].join("\t"));});}
fs.writeFileSync("out/saonon-dong-tach.tsv","n\tmodel\tsố ô\ttrạng thái\tdòng\ttiếp 1\ttiếp 2\n"+rows.join("\n")+"\n");
console.log(rows.length); for(const r of rows)console.log(r.split("\t").slice(0,5).join(" | "));
