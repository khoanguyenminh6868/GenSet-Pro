const fs=require("fs");const N=require("./newitems.json");
const R="wB/suppliers/sources/";
const norm=(s)=>String(s).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g,"");
const cache={};const lines=(f)=>cache[f]||(cache[f]=fs.readFileSync(f,"utf8").split("\n"));
const secRe=/^\s*(50\s*HZ|60\s*HZ|50HZ\/60HZ|UNIT|Emission|\d+\s*Hz|ESP\/|Generating|Electric|Hz|50 Hz|60 Hz|Tier|EU Stage)/i;
const out={},bad=[];
for(const [doc,k,it] of N){ if(it.src.table!=null||k!=="power_kwm"||!it.ext)continue;
  const key=norm(doc.split(":")[1]),sup=it.src.supplierId,n=it.src.n,f=R+sup+"/"+n+".md",L=lines(f);
  const num=String(it.value.kwm);const found=[];
  L.forEach((l,i)=>{ if(!norm(l).includes(key))return;
     // model token = first alnum run; require the key normalized equals normalized prefix of line up to first 2+ spaces after possibly leading litres
     const toks=l.trim().split(/\s{2,}/);const cand=toks.slice(0,2).map(norm);
     if(!cand.includes(key))return;
     const rest=l.slice(l.indexOf(toks[cand.indexOf(key)])+toks[cand.indexOf(key)].length).trim().split(/\s+/);
     const idx=rest.findIndex(t=>t===num); if(idx<0)return;
     // section: nearest preceding line index with 'Hz' header
     let s=i;while(s>0&&!/(\b50\s*HZ\b|\b60\s*HZ\b|Emission -|UNIT:)/i.test(L[s]))s--;
     // header line: nearest preceding line containing Prime|PRP|Standby|ESP|kWm
     let h=i;while(h>0&&!/(Prime|PRP|ESP)/i.test(L[h])||h>=i)h--;
     found.push({i,idx,s,h,rest:rest.slice(0,6).join(" ")});});
  if(!found.length){bad.push([doc,sup,n,num]);continue;}
  for(const x of found){const sig=[sup,n,"sec@"+x.s,"hdr@"+x.h,it.cond.rating,"hz"+(it.cond.hz??"-"),"rpm"+(it.cond.rpm??"-"),it.cond.output??"-",it.unit,"idx"+x.idx].join(" ");(out[sig]||(out[sig]=[])).push(doc+"@"+(x.i+1));}
}
console.log("no-line",bad.length,JSON.stringify(bad.slice(0,10)));
for(const [s,l] of Object.entries(out).sort())console.log(String(l.length).padStart(3),s,l[0]);
