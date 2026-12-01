import fs from "node:fs";
const [FA,FB,OUT]=process.argv.slice(2);
const A=JSON.parse(fs.readFileSync(FA,"utf8")), B=JSON.parse(fs.readFileSync(FB,"utf8"));
const sup=(k)=>k.split("|")[0]; const noAlt=(k)=>{const p=k.split("|");p[2]="";return p.join("|")};
const keys=[...new Set([...Object.keys(A),...Object.keys(B)])].sort();
let changedL=0, outN=0, inN=0, rankN=0; const bySup=new Map(); const lines=["luot\tloai\tdong\tncc\thang_goc\thang_moi"];
for(const k of keys){ const a=(A[k]?.top||[]).map(noAlt), b=(B[k]?.top||[]).map(noAlt); const sa=new Set(a), sb=new Set(b);
  const o=a.filter(x=>!sb.has(x)), n=b.filter(x=>!sa.has(x)); const ra=a.filter(x=>sb.has(x)&&a.indexOf(x)!==b.indexOf(x));
  if(o.length||n.length||ra.length){ changedL++; }
  for(const x of o){ outN++; bySup.set(sup(x),(bySup.get(sup(x))||0)+1); lines.push([k,"ra",x.slice(0,90),sup(x),a.indexOf(x)+1,""].join("\t")); }
  for(const x of n){ inN++; lines.push([k,"vào",x.slice(0,90),sup(x),"",b.indexOf(x)+1].join("\t")); }
  for(const x of ra){ rankN++; }
}
console.log(FB,"lượt",keys.length,"lượt đổi",changedL,"dòng ra",outN,"dòng vào",inN,"đổi hạng",rankN, [...bySup].sort((a,b)=>b[1]-a[1]).slice(0,8));
if(OUT) fs.writeFileSync(OUT,lines.join("\n")+"\n");
// all
