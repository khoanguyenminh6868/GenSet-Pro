import fs from "node:fs";
const R = JSON.parse(fs.readFileSync(process.env.D||"dump.json","utf8"));
const ok = (n)=>typeof n==="number"&&isFinite(n)&&n>0&&n<=20000;
function itemKeys(it, col){ // col kwm|hp
  const v=it.value||{}; const x=v[col]; const u = col==="kwm"?"kW":"HP";
  if (x===undefined) return ["khac"];
  if (typeof x==="number") return ok(x)?[`${u}|${x}`]:["khac"];
  if (Array.isArray(x)) { if (x.length===2 && x.every(ok)) return x.map(n=>`${u}|${n}`); return null /*skip*/; }
  if (x&&typeof x==="object"&&ok(x.min)&&ok(x.max)&&x.min<x.max) return [`${u}|${x.min}-${x.max}`];
  return ["khac"];
}
const expect = (r, useMaker=true)=>{
  const mk=new Set(r.makers);
  const all=[...(r.pk||[]).map(i=>[i,"kwm"]),...(r.ph||[]).map(i=>[i,"hp"])];
  let pick=all;
  const own=all.filter(([i])=>i.maker&&(i.ids||[]).some(x=>mk.has(x)));
  if (useMaker&&own.length) pick=own;
  const out=new Set(); let skipped=0;
  for (const [i,c] of pick){ const ks=itemKeys(i,c); if(ks===null){skipped++;continue;} ks.forEach(k=>out.add(k)); }
  return {keys:[...out], skipped, usedMaker: useMaker&&own.length>0};
};
const norm = (a)=>JSON.stringify([...new Set(a)].sort());
let ok0=0, diffs=[];
let withNum=0, noNum=0, fromMaker=0, fromNcc=0, onlyKhac=0, nofield=0;
const out=[];
for (const r of R){
  const e=expect(r);
  const num = e.keys.filter(k=>k!=="khac");
  const pageNum=r.pagePow.filter(k=>k!=="khac");
  if (num.length){withNum++; e.usedMaker?fromMaker++:fromNcc++;} else {noNum++; if(e.keys.length) onlyKhac++; if(!(r.pk||r.ph)) nofield++;}
  if (norm(e.keys)===norm(r.pagePow)) ok0++; else diffs.push({key:r.key, exp:e.keys, page:r.pagePow, usedMaker:e.usedMaker, skipped:e.skipped, mk:r.makers, mkKeys:r.makerKeys.includes("engPower")});
  out.push([r.key,r.model,r.make||"",e.usedMaker?"so-hang":"ncc",e.keys.join(" "),r.pagePow.join(" ")].join("\t"));
}
console.log({total:R.length, equal:ok0, diff:diffs.length, withNum, noNum, fromMaker, fromNcc, onlyKhac, nofield});
fs.writeFileSync((process.env.D||"x")+".mypow.tsv", out.join("\n"));
console.log(JSON.stringify(diffs.slice(0,25),null,0));
fs.writeFileSync((process.env.D||"x")+".diffs.json", JSON.stringify(diffs));
