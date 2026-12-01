import fs from "node:fs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const B=rd("out/nl-bang-ban-ghi.tsv"), M=rd("out/nl-bang.tsv");
const m3=new Set(M.filter(t=>t.unitGas==="1").map(t=>`${t.ncc}|${t.n}|${t.ti}`));
const rows=B.filter(r=>(+r.And>0||+r.Tnd>0||m3.has(`${r.ncc}|${r.n}|${r.ti}`)||r.url_khi_xang)&&r.rec_fuel.includes("∅"));
console.log("bảng có dấu khí/xăng (nhãn A/C, tiêu đề T, m³/h, URL) mà có bản ghi chưa ghi fuel:",rows.length,"bản ghi",rows.reduce((a,r)=>a+(+r.nrec),0),"NCC",new Set(rows.map(r=>r.ncc)).size);
const g=new Map(); for(const r of rows){ const k=r.ncc; const e=g.get(k)||{t:0,b:0,why:new Set()}; e.t++; e.b+=+r.nrec; if(+r.And>0)e.why.add("nhãn Fuel=khí/xăng"); if(+r.Tnd>0)e.why.add("tiêu đề"); if(m3.has(`${r.ncc}|${r.n}|${r.ti}`))e.why.add("m³/h"); if(r.url_khi_xang)e.why.add("URL"); g.set(k,e);} 
console.log([...g].sort((a,b)=>b[1].b-a[1].b).slice(0,40).map(([k,e])=>`${k}: ${e.t} bảng, ${e.b} bản ghi [${[...e.why].join(",")}]`).join("\n"));
fs.writeFileSync("out/nl-khi-xang-chua-ghi.tsv","ncc\tn\tti\tnrec\trec_fuel\tnhan_khi\ttieu_de_khi\turl_khi\tm3h\n"+rows.map(r=>[r.ncc,r.n,r.ti,r.nrec,r.rec_fuel,r.And,r.Tnd,r.url_khi_xang,m3.has(`${r.ncc}|${r.n}|${r.ti}`)?1:0].join("\t")).join("\n")+"\n");
