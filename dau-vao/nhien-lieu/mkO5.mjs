import fs from "node:fs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const B=rd("out/nl-bang-ban-ghi.tsv"); const M=rd("out/nl-bang.tsv"); const m3=new Set(M.filter(t=>t.unitGas==="1").map(t=>`${t.ncc}|${t.n}|${t.ti}`));
const O=rd("out/nl-o.tsv"); const ndNcc=new Set(); for(const r of O){ if("ACDLTO".includes(r.cls[0])&&r.kinds&&r.kinds.split("+").some(k=>!["diesel","hfo","dualfuel","other",""].includes(k))) ndNcc.add(r.ncc); }
for(const b of B){ if(+b.gasSign||+b.And||+b.Tnd||+b.Tmix||b.url_khi_xang||b.rec_fuel!=="∅"||m3.has(`${b.ncc}|${b.n}|${b.ti}`)) ndNcc.add(b.ncc); }
const m={}; let n=0,recs=0; const ncc=new Set(); for(const b of B){ if(b.O4==="1"&&!(+b.xung_dot_khoa)&&!ndNcc.has(b.ncc)){ m[`${b.ncc}|${b.n}|${b.ti}`]=1; n++; recs+=+b.nrec; ncc.add(b.ncc);} }
fs.writeFileSync("out/fueltab-O5.json",JSON.stringify(m)); console.log("O5 bảng",n,"bản ghi",recs,"NCC",ncc.size,"NCC có dấu khí/xăng ở đâu đó",ndNcc.size);
