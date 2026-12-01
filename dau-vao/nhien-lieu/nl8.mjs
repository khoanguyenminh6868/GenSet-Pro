import fs from "node:fs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const conf=rd("out/nl-mau-thuan.tsv"); const cset=new Set(conf.map(c=>c.decl.split("|")[0]+"|"+c.eng));
const nk=(s)=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,"");
const cs2=new Set([...cset].map(x=>{const [a,b]=x.split("|");return a+"|"+nk(b)}));
const A=JSON.parse(fs.readFileSync("run/base.json","utf8"));
const base=Object.values(A).reduce((a,v)=>a+(v.top||[]).length,0);
const all=Object.values(A).reduce((a,v)=>a+(v.all||[]).length,0);
console.log("gốc: lượt",Object.keys(A).length,"gói",new Set(Object.keys(A).map(k=>k.split("#")[0])).size,"dòng top",base,"dòng all",all);
const sup=(k)=>k.split("|")[0];
for(const v of ["O1","O2","O4","O5","B"]){ const T=rd(`out/so-${v}.tsv`); const ra=T.filter(r=>r.loai==="ra"), vao=T.filter(r=>r.loai==="vào");
  const lt=new Set(T.map(r=>r.luot)); const gp=new Set([...lt].map(x=>x.split("#")[0]));
  const raConf=ra.filter(r=>{const p=r.dong.split("|");return cs2.has(p[0]+"|"+nk(p[1]))}).length;
  const bySup=new Map(); for(const r of ra) bySup.set(r.ncc,(bySup.get(r.ncc)||0)+1);
  console.log(v,"lượt đổi",lt.size,"/ 34; gói",gp.size,"/ 28; ra",ra.length,"vào",vao.length,"; ra thuộc (NCC, khoá động cơ) có mâu thuẫn:",raConf,"; NCC có dòng ra",bySup.size);
  // hạng ra
  const topra=ra.filter(r=>+r.hang_goc<=5).length; console.log("   ra ở hạng 1–5 gốc:",topra);
}
