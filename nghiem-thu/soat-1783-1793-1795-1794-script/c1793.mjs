// Soát độc lập #1793 saonon: so MỌI use của saonon n5001-5008 (catalog build) với dòng chữ PDF thô (.txt pdf-dot-3/tai)
import fs from "node:fs";
const R=JSON.parse(fs.readFileSync("out/rec-saonon-p1793.json","utf8")), M=JSON.parse(fs.readFileSync("out/rec-saonon-main.json","utf8"));
const P="data/pdf/pdf-dot-3/text/saonon/";
const srcOf={}; // n -> pdf id
for(let n=5001;n<=5008;n++){const t=fs.readFileSync(`wt/p1793/suppliers/sources/saonon/${n}.md`,"utf8");srcOf[n]=t.match(/(2019\d+)\.pdf/)[1];}
const norm=s=>String(s).replace(/\s+/g,"").replace(/[（）]/g,"").toUpperCase();
const raw={}; const odd=[];
for(const [n,id] of Object.entries(srcOf)){
  const lines=fs.readFileSync(P+id+".txt","utf8").split("\n"); raw[n]=[];
  for(const l of lines){ if(!/^\| ?S?\d*[A-Z]*\d+[A-Z0-9]*\s*\|/.test(l) && !/^\| S\d/.test(l)) continue;
    const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/);
    if(c.length===16) raw[n].push({c,line:l});
    else if(c.length===32){raw[n].push({c:c.slice(0,16),line:l,half:1});raw[n].push({c:c.slice(16),line:l,half:2});}
    else odd.push([n,c.length,l.slice(0,120)]);
  }
}
let tot=0;for(const n in raw){tot+=raw[n].length;console.log("raw rows",n,srcOf[n],raw[n].length)}
console.log("raw rows total",tot,"odd-width lines",odd.length);
for(const o of odd.slice(0,40))console.log("  odd",o.join(" | "));
// index uses by (n,line)
const mainKeys=new Set(M.map(x=>x.kind+"|"+x.u.n+"|"+x.u.line));
const news=R.filter(x=>x.u.n>=5001&&x.u.n<=5008);
console.log("uses saonon: main",M.length,"PR",R.length,"mới n5001-5008",news.length,"cũ mất:",M.filter(m=>!R.some(r=>r.kind===m.kind&&r.u.n===m.u.n&&r.u.line===m.u.line)).length);
const bad=[];const seenRaw=new Set();
const freqOf=n=>+((fs.readFileSync(`wt/p1793/suppliers/sources/saonon/${n}.md`,"utf8").match(/\((\d\d)Hz\)/)||[])[1]);
const num=x=>+String(x).replace(/,/g,"");
for(const x of news){
  const u=x.u, n=u.n, cands=raw[n].filter(r=>norm(r.c[0])===norm(u.genset||""));
  if(!cands.length){bad.push([x.kind,n,u.genset,"KHÔNG có dòng PDF thô cùng model"]);continue;}
  // chọn dòng thô khớp động cơ / đầu phát tùy loại
  const E=x.kind==="engines"?u.model:u.other, A=x.kind==="alternators"?u.model:u.other;
  let hit=cands.find(r=>norm(r.c[12])===norm(E||"")&&norm(r.c[15])===norm(A||""));
  if(!hit){bad.push([x.kind,n,u.genset,`không dòng thô khớp động cơ ${E} + đầu phát ${A}; thô: ${cands.map(r=>r.c[12]+"/"+r.c[15]).join(" ; ")}`]);continue;}
  seenRaw.add(n+"|"+hit.line+"|"+(hit.half||0));
  const c=hit.c, p=u.power||{};
  const want={ "standby.kVA":num(c[2]),"standby.kW":num(c[3]),"prime.kVA":num(c[4]),"prime.kW":num(c[5]) };
  const got={ "standby.kVA":p.standby?.kVA,"standby.kW":p.standby?.kW,"prime.kVA":p.prime?.kVA,"prime.kW":p.prime?.kW };
  for(const k in want) if(got[k]!==want[k]) bad.push([x.kind,n,u.genset,`công suất ${k}: PR ${got[k]} ≠ PDF ${want[k]}`]);
  if(u.freq!==freqOf(n)) bad.push([x.kind,n,u.genset,`Hz PR ${u.freq} ≠ tiêu đề ${freqOf(n)}`]);
  if(!(want["standby.kVA"]>want["prime.kVA"])) bad.push([x.kind,n,u.genset,`PDF standby kVA ${c[2]} ≤ prime ${c[4]}`]);
  const sp=Object.fromEntries((u.specs||[]).map(s=>[s.key,s.value])), enc=Object.fromEntries((u.encSpecs||[]).map(s=>[s.key,s.value]));
  const cmp=(k,v,w)=>{ if(v!==undefined && norm(v)!==norm(w)) bad.push([x.kind,n,u.genset,`${k}: PR ${v} ≠ PDF ${w}`]); if(v===undefined) bad.push([x.kind,n,u.genset,`${k}: PR thiếu (PDF ${w})`]); };
  if(x.kind==="engines"){
    cmp("fuel",sp.fuel,c[6]); cmp("dims",sp.dims,c[7]); cmp("weight",sp.weight,c[9]); cmp("tank",sp.tank,c[11]); cmp("oil",sp.oil,c[13]);
    cmp("dims@enc",enc.dims,c[8]); cmp("weight@enc",enc.weight,c[10]);
    if(u.other && norm(u.other)!==norm(c[15])) bad.push([x.kind,n,u.genset,`đầu phát đi kèm PR ${u.other} ≠ PDF ${c[15]}`]);
  }
  if(x.kind==="alternators" && u.other && norm(u.other)!==norm(c[12])) bad.push([x.kind,n,u.genset,`động cơ đi kèm PR ${u.other} ≠ PDF ${c[12]}`]);
}
console.log("kiểm",news.length,"use; sai/lạ:",bad.length);
for(const b of bad)console.log("  ",b.join(" | "));
// phủ ngược: dòng thô không có use
const miss=[];for(const n in raw)for(const r of raw[n]){const k=n+"|"+r.line+"|"+(r.half||0);if(!seenRaw.has(k))miss.push([n,r.c[0],r.c[12],r.c[15]]);}
console.log("dòng PDF thô không được use nào đại diện:",miss.length);
for(const m of miss)console.log("   thô-không-có-use",m.join(" | "));
const byKind={};for(const x of news)byKind[x.kind]=(byKind[x.kind]||0)+1;console.log(byKind);
