import fs from "node:fs";
const raw=JSON.parse(fs.readFileSync("out/senci-raw-rows.json","utf8"));
const R=JSON.parse(fs.readFileSync("out/rec-senci-p1795.json","utf8")), M=JSON.parse(fs.readFileSync("out/rec-senci-main.json","utf8"));
const news=R.filter(x=>x.u.n===5001), norm=s=>String(s).replace(/\s+/g,"").toUpperCase();
console.log("uses senci: m1793",M.length,"PR",R.length,"mới 5001",news.length,"kind",JSON.stringify(news.reduce((a,x)=>(a[x.kind]=(a[x.kind]||0)+1,a),{})),"cũ mất",M.filter(m=>!R.some(r=>r.kind===m.kind&&r.u.n===m.u.n&&r.u.line===m.u.line)).length);
const bad=[], used=new Set(); const num=x=>+String(x).replace(/,/g,"");
for(const x of news){const u=x.u; const E=u.model;
  const cands=raw.filter(r=>r.c.length===11&&norm(r.c[0])===norm(u.genset)&&norm(r.c[4])===norm(E));
  if(!cands.length){bad.push([u.genset,E,"không dòng 11 ô cùng model+động cơ trong PDF"]);continue;}
  const hzs=[...new Set(cands.map(r=>+r.hz))];
  let r=cands.find(r=>+r.hz===u.freq)||cands[0]; used.add(r.i);
  const c=r.c;
  if(+r.hz!==u.freq) bad.push([u.genset,E,`Hz PR ${u.freq}; PDF gần nhất ${hzs.join("/")}`]);
  const p=u.power||{};
  if(p.standby?.kW!==num(c[2])) bad.push([u.genset,E,`ESP kW PR ${p.standby?.kW} ≠ PDF ${c[2]}`]);
  if(p.prime?.kW!==num(c[3])) bad.push([u.genset,E,`PRP kW PR ${p.prime?.kW} ≠ PDF ${c[3]}`]);
  if(!(num(c[2])>num(c[3]))) bad.push([u.genset,E,`PDF ESP ${c[2]} ≤ PRP ${c[3]} (chưa bị loại)`]);
  const sp=Object.fromEntries((u.specs||[]).map(s=>[s.key,s.value])), enc=Object.fromEntries((u.encSpecs||[]).map(s=>[s.key,s.value]));
  const cmp=(k,v,w)=>{ if(v===undefined) bad.push([u.genset,E,`${k}: PR thiếu (PDF ${w})`]); else if(norm(v)!==norm(w)) bad.push([u.genset,E,`${k}: PR ${v} ≠ PDF ${w}`]); };
  cmp("dims",sp.dims,c[7]); cmp("weight",sp.weight,c[8]); cmp("dims@enc",enc.dims,c[9]); cmp("weight@enc",enc.weight,c[10]);
  const keys=Object.keys(sp); const cyl=sp.cylinders??sp.cyl; const disp=sp.displacement??sp.disp;
  if(cyl===undefined||disp===undefined) bad.push([u.genset,E,`thiếu cyl/disp: keys ${keys.join(",")}`]); else { if(norm(String(cyl).replace(/^L|V/i,""))!==norm(c[5].replace(/^[LV]/i,""))) bad.push([u.genset,E,`cyl PR ${cyl} ≠ PDF ${c[5]}`]); if(num(disp)!==num(c[6])) bad.push([u.genset,E,`disp PR ${disp} ≠ PDF ${c[6]}`]); }
}
console.log("kiểm",news.length,"sai/lạ",bad.length); for(const b of bad)console.log("  ",b.join(" | "));
console.log("keys specs mẫu:",JSON.stringify(news[0].u.specs.map(s=>s.key+"="+s.value)),"freq",news[0].u.freq);
