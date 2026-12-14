import fs from "node:fs";
const L=(p)=>JSON.parse(fs.readFileSync(p,"utf8"));
const walk=(a,b,p,out)=>{ if(JSON.stringify(a)===JSON.stringify(b))return; if(a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)){ const ks=new Set([...Object.keys(a),...Object.keys(b)]); for(const k of ks) walk(a[k],b[k],p+"."+k,out);} else out.push([p,a,b]); };
for(const k of ["IB2600626251"]){
  const m=L(`o0-main-${k}/result.checked.json`), n=L(`o0-new-${k}/result.checked.json`);
  console.log("=====",k,"whole result equal:",JSON.stringify(m)===JSON.stringify(n));
  const key=c=>c.engine?.model+"|"+(c.suppliers||[]).map(s=>s.supplierId+s.n).join(",");
  const nm=new Map(n.configs.map(c=>[key(c),c]));
  for(const c of m.configs){ const d=nm.get(key(c)); if(!d){console.log("MISSING in new:",key(c));continue;} const out=[]; walk(c,d,"",out); console.log(`#${c.rank}->#${d.rank} ${key(c)} diffs:`,out.length); for(const [p,a,b] of out.slice(0,14)) console.log("   ",p,"|",JSON.stringify(a)?.slice(0,160),"=>",JSON.stringify(b)?.slice(0,200)); }
  const outTop=[]; walk({...m,configs:0},{...n,configs:0},"",outTop); console.log("top-level non-config diffs:",outTop.map(x=>x[0]+" "+JSON.stringify(x[1])?.slice(0,120)+" => "+JSON.stringify(x[2])?.slice(0,160)).join("\n   "));
}
