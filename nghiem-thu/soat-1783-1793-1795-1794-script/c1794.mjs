import fs from "node:fs";
const T="data/pdf/pdf-dot-3/text/tide-power/";
const files={50:T+"50Hz-Diesel-Genset-Selector-Sheets-v2603.txt",60:T+"60Hz-Diesel-Genset-Selector-Sheets-v2603.txt"};
const A=JSON.parse(fs.readFileSync("out/rec-tide-m1789.json","utf8")),B=JSON.parse(fs.readFileSync("out/rec-tide-m1794.json","utf8"));
const k=x=>x.kind+"|"+x.u.n+"|"+x.u.line;const sa=new Set(A.map(k));const nw=B.filter(x=>!sa.has(k(x)));
const raw={50:[],60:[]};
for(const hz of [50,60]){const L=fs.readFileSync(files[hz],"utf8").split("\n");L.forEach((l,i)=>{const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/);if(c.length>=8&&/^[\d.]+$/.test(c[0])&&/^[\d.]+$/.test(c[1])&&/^[\d.]+$/.test(c[2])&&/^[\d.]+$/.test(c[3])&&/^(FB|PC|FC)-?\d/.test(c[7]))raw[hz].push({i:i+1,c:c.slice(0,8),l});});}
console.log("raw lead rows",raw[50].length,raw[60].length);
const bad=[],seen=new Set();const eng=nw.filter(x=>x.kind==="engines"),ctl=nw.filter(x=>x.kind==="controllers");
const num=x=>+x;
for(const x of nw){const u=x.u;
  const lc=u.line.replace(/^\|\s*/,"").split(/\s*\|\s*/); // model, prW, prVA, esW, esVA, engine, reg, ctl
  const want=[lc[1],lc[2],lc[3],lc[4],lc[5],lc[6],lc[7],lc[0]].join("|");
  const r=raw[u.freq].find(r=>r.c.join("|")===want);
  if(!r){bad.push([x.kind,u.n,u.genset,"dòng của PR không khớp 8 ô dòng thô nào ("+want+")"]);continue;}
  seen.add(u.freq+"|"+r.i);const c=r.c;
  if(u.genset!==c[7])bad.push([x.kind,u.n,u.genset,`genset ≠ ${c[7]}`]);
  if(u.power?.prime?.kW!==num(c[0]))bad.push([x.kind,u.n,u.genset,`PRP kW PR ${u.power?.prime?.kW} ≠ ${c[0]}`]);
  if(u.power?.prime?.kVA!==num(c[1]))bad.push([x.kind,u.n,u.genset,`PRP kVA PR ${u.power?.prime?.kVA} ≠ ${c[1]}`]);
  if(u.power?.standby?.kW!==num(c[2]))bad.push([x.kind,u.n,u.genset,`ESP kW PR ${u.power?.standby?.kW} ≠ ${c[2]}`]);
  if(u.power?.standby?.kVA!==num(c[3]))bad.push([x.kind,u.n,u.genset,`ESP kVA PR ${u.power?.standby?.kVA} ≠ ${c[3]}`]);
  if(x.kind==="engines"&&norm(u.model)!==norm(c[4]))bad.push([x.kind,u.n,u.genset,`động cơ PR ${u.model} ≠ ${c[4]}`]);
  if(x.kind==="controllers"&&norm(x.model)!==norm(c[6]))bad.push([x.kind,u.n,u.genset,`BĐK PR ${x.model} ≠ ${c[6]}`]);
  if(x.kind==="engines"){const ct=(u.specs||[]).find(s=>s.key==="controller")?.value; if(ct!==c[6])bad.push([x.kind,u.n,u.genset,`spec controller ${ct} ≠ ${c[6]}`]);}
  if(u.freq!==(u.n===5001?50:60))bad.push([x.kind,u.n,u.genset,`Hz ${u.freq} ≠ n${u.n}`]);
  const pw=num(c[0]),pa=num(c[1]),ew=num(c[2]),ea=num(c[3]);
  if(Math.abs(pa*0.8-pw)>Math.max(0.5,pw*0.02))bad.push([x.kind,u.n,u.genset,`PRP kW ${pw} ≠ 0,8×${pa}`]);
  if(Math.abs(ea*0.8-ew)>Math.max(0.5,ew*0.02))bad.push([x.kind,u.n,u.genset,`ESP kW ${ew} ≠ 0,8×${ea}`]);
  const ratio=ew/pw; if(ratio<1.05||ratio>1.2)bad.push([x.kind,u.n,u.genset,`ESP/PRP ${ratio.toFixed(2)}`]);
  const m=c[7].match(/\d+/); if(+m[0]!==pa)bad.push([x.kind,u.n,u.genset,`số model ${m[0]} ≠ PRP kVA ${pa}`]);
}
function norm(s){return String(s).replace(/\s/g,"").toUpperCase()}
console.log("kiểm",nw.length,"use mới; sai/lạ",bad.length);for(const b of bad.slice(0,60))console.log("  ",b.join(" | "));
// phủ ngược: dòng thô trên trang 1-2 không có bản ghi: dùng tập genset của B (cả cũ)
const have=new Set(B.filter(x=>x.kind==="engines"&&(x.u.n===5001||x.u.n===5002)).map(x=>x.u.freq+"|"+x.u.genset));
const haveAllOld=new Set(A.filter(x=>x.kind==="engines"&&(x.u.n===5001||x.u.n===5002)).map(x=>x.u.freq+"|"+x.u.genset));
let unrec=[];for(const hz of [50,60])for(const r of raw[hz]){if(!have.has(hz+"|"+r.c[7]))unrec.push([hz,r.i,r.l.slice(0,90)]);}
console.log("dòng thô lead (mọi trang) không có bản ghi nào ở n5001/5002 (PR):",unrec.length);
fs.writeFileSync("out/tide-dong-thieu.tsv",unrec.map(x=>x.join("\t")).join("\n")+"\n");
