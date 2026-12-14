import fs from "node:fs";
const L=(p)=>JSON.parse(fs.readFileSync(p,"utf8"));
const walk=(a,b,p,out)=>{ if(JSON.stringify(a)===JSON.stringify(b))return; if(a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)){ const ks=new Set([...Object.keys(a),...Object.keys(b)]); for(const k of ks) walk(a[k],b[k],p+"."+k,out);} else out.push([p,a,b]); };
for (const d of process.argv.slice(2)) { const a=L(`${d}/result.checked.json`), b=L(`${d}/result.checked2.json`); const out=[]; walk(a,b,"",out); console.log(d,"diff paths:",out.length); for(const [p,x,y] of out.slice(0,8)) console.log("  ",p,"|",JSON.stringify(x)?.slice(0,140),"=>",JSON.stringify(y)?.slice(0,140)); }
