// mã động cơ của dòng cũ có thêm ô: khớp CHÍNH XÁC (bỏ dấu chấm / hoa thường) với token đứng ngay sau 4 số công suất, đếm số lượt
import fs from "node:fs";
const S=process.argv[2];
const after=JSON.parse(fs.readFileSync(`${S}/after.json`,"utf8"));
const nd=(s)=>String(s).toLowerCase().replace(/[.\s]/g,"");
const cells=(r)=>r.split("|").slice(1,-1).map(x=>x.trim());
const weak=[];let total=0;
for(const n of [4003,4004,4005,4006,4007,4008,4013]){
  const t=after.specTables.find(x=>x.n===n);
  const md=fs.readFileSync(`${S}/src/${n}.md`,"utf8");
  const secs=md.split(/^--- Chữ OCR lượt /m).slice(1).map(b=>({id:b[0],lines:b.split("\n").slice(1)}));
  for(const [i,r] of t.rows.entries()){
    const c=cells(r); if(!(c[7]||c[8]||c[9])) continue; total++;
    const [g,pk,pv,sk,sv,eng]=c; const ok=new Set(), other=[];
    for(const s of secs) for(const ln of s.lines){
      const tk=ln.split(/[\s|]+/).filter(Boolean);
      for(let j=0;j+4<tk.length;j++){
        if(nd(tk[j])===nd(pk)&&nd(tk[j+1])===nd(pv)&&nd(tk[j+2].replace(/[\]}]/g,""))===nd(sk)&&nd(tk[j+3].replace(/[\]}]/g,""))===nd(sv)){
          if(nd(tk[j+4])===nd(eng)) ok.add(s.id); else other.push(`${s.id}:${tk[j+4]}`);
          break;}
      }
    }
    if(ok.size<2) weak.push(`n${n} r${i} ${g} ${eng} khớp ${[...ok].join("")||"-"} khác ${other.join(",")}`);
  }
}
console.log("dòng có ô thêm:",total,"mã động cơ khớp CHÍNH XÁC < 2 lượt:",weak.length); console.log(weak.join("\n"));
