const fs=require("fs");const N=require("./newitems.json");const ok=new Set(require("./tbl-ok.json"));
const a=require("./dM.json"),b=require("./dB.json");const st=JSON.stringify;const A=new Map(a.map(d=>[d.id,d]));
const rows=[["doc","truong","muc","hz_hoac_rpm","co_so_do","don_vi","so","raw","nguon","loai","cach_kiem","ket_qua"]];
const cond=(it)=>[it.cond?.hz!=null?it.cond.hz+"Hz":"",it.cond?.rpm!=null?it.cond.rpm+"rpm":""].filter(Boolean).join("/")||"-";
for(const [doc,k,it] of N){ if(!it.ext)continue;const src=`${it.src.supplierId}:${it.src.n}`+(it.src.table!=null?`:b${it.src.table}:d${it.src.row}`:"");
 let loai,cach,kq="OK";
 if(k==="power_kwm"){ if(it.src.table==null){loai="brochure";cach="expect.js: tự đọc lại cả tệp brochure, so tập (model|mức|số|Hz-rpm|gross-net)";}
   else {const key=doc+"|"+it.cond.rating+"|"+(it.cond.hz??it.cond.rpm??"-")+"|"+it.cond.output+"|"+it.value.kwm+"|"+it.src.supplierId+":"+it.src.n+":"+it.src.table+":"+it.src.row;
     if(ok.has(key)){loai="bang";cach="tbl.js: ô đúng cột/hàng của model; nhãn mức + đơn vị + Hz/rpm có chữ";}
     else {loai="bang-nhan-trung";cach="đọc tay: nhãn 常用功率 (prime) / 备用功率 (standby) kWm/rpm, đúng cột model";}}}
 else {loai=k;cach="đọc tay dòng nguồn (tờ một model: tiêu đề tờ ghi model; ô đúng nhãn)";}
 rows.push([doc,k,it.cond?.rating||"-",cond(it),it.cond?.output||"-",it.unit||"(nguồn không ghi)",st(it.value.kwm??it.value),String(it.raw).replace(/\t/g," "),src,loai,cach,kq]);}
// old items with added ids
const idOf=(it)=>st([it.value,it.unit??null,it.cond??null]);
for(const d of b){if(d.part!=="engine")continue;const da=A.get(d.id);for(const k of Object.keys(da.fields)){for(const it of da.fields[k]){const m=(d.fields[k]||[]).find(x=>idOf(x)===idOf(it));if(!m)continue;const add=(m.ids||[]).filter(x=>!(it.ids||[]).includes(x));if(!add.length)continue;
  rows.push([d.id,k,it.cond?.rating||"-",cond(it),it.cond?.output||"-",it.unit||"-",st(it.value.kwm??it.value),"(mục cũ, thêm id "+add.join(",")+")","id "+add.join(",")+" thêm vào mục có sẵn",k==="power_kwm"?"bang-yuchai-id-them":"toc-do-id-them",k==="power_kwm"?"yadd.js: tìm lại ô PRP/ESP (kW/rpm) đúng cột model trong bảng Yuchai":"đọc tay n1032 'Engine Speed | 1500 rev/min | 1800 rev/min' / tờ Lister Petter","OK"]);}}}
// bhp relabel
rows.push(["engine:403D15G","power_hp","-","-","gross","hp→bhp","16.4/18.1/19.7/21.7","Gross bhp","perkins:1027:b175","doi-don-vi","đọc tay: tiêu đề cột 'Gross bhp'; cùng số","OK"]);
fs.writeFileSync("soat-1721-1725.tsv",rows.map(r=>r.join("\t")).join("\n")+"\n");
const cnt={};for(const r of rows.slice(1)){cnt[r[9]]=(cnt[r[9]]||0)+1;}console.log(rows.length-1,cnt);
