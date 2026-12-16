import fs from "node:fs";
const I=JSON.parse(fs.readFileSync("out/inputs1783.json","utf8"));
const ka=Object.keys(I.bidhist),kb=Object.keys(I.bot);
console.log("cùng tập khoá lượt:",JSON.stringify(ka.sort())===JSON.stringify(kb.sort()),ka.length,kb.length);
const src={};for(const v of Object.values(I.meta))src[v.src]=(src[v.src]||0)+1;console.log("nguồn chữ gói:",src);
const diffKeys=(a,b)=>{const r=[];const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);for(const k of keys)if(JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]))r.push(k);return r;};
let same=0,chg=0;const cat={};const per={};
for(const k of ka){const a=I.bidhist[k],b=I.bot[k];
  const ds=[];
  if(a.cap?.toString()!==b.cap?.toString()&&JSON.stringify(a.cap)!==JSON.stringify(b.cap))ds.push("cap");
  for(const f of ["origin","auto","sync","partsOnly","brand","gs"])if(JSON.stringify(a[f])!==JSON.stringify(b[f]))ds.push(f);
  for(const h of diffKeys(a.hints,b.hints))ds.push("hints."+h);
  per[k]=ds; if(ds.length){chg++;for(const d of ds)cat[d]=(cat[d]||0)+1;}else same++;
}
console.log("lượt đầu vào y nhau:",same,"đổi ít nhất một đầu vào:",chg);
console.log(Object.entries(cat).sort((x,y)=>y[1]-x[1]).map(e=>e.join(" ")).join(", "));
// chỉ khác 'quote' trong hints?
let onlyQuote=0;for(const k of ka){const a=I.bidhist[k],b=I.bot[k];if(!per[k].length&&JSON.stringify(a.hintsQ)!==JSON.stringify(b.hintsQ))onlyQuote++;}
console.log("đầu vào y nhau nhưng khác câu trích (quote/…):",onlyQuote);
fs.writeFileSync("out/inputs1783-per.json",JSON.stringify(per));
// ca tàu
const t=Object.keys(I.bot).filter(k=>k.startsWith("IB2200044785"));for(const k of t)console.log(k,"hints.marine/trait bidhist",JSON.stringify(I.bidhist[k].hints?.marine??I.bidhist[k].hints?.trait?.marine),"bot",JSON.stringify(I.bot[k].hints?.marine??I.bot[k].hints?.trait?.marine));
