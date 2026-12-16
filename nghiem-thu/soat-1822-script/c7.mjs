import fs from "node:fs";
const D="/tmp/claude-0/s/278245308256/scratchpad";
const B=JSON.parse(fs.readFileSync(D+"/gop-base.json","utf8")),H=JSON.parse(fs.readFileSync(D+"/gop-head.json","utf8"));
const sup=k=>k.split("|")[0];
const keys=Object.keys(B);console.log("lượt base",keys.length,"head",Object.keys(H).length,"lỗi",keys.filter(k=>B[k].error||H[k]?.error).length);
const gm=new Set(JSON.parse(fs.readFileSync(D+"/gm39.json","utf8")));const newRows={has:(r)=>sup(r)==="genmac"&&gm.has(r.split("|")[4])};
let changed=0,plus=0,minus=0;const cls={};const rows=[];let nonG=0;
for(const k of keys){const b=B[k],h=H[k];if(!h){console.log("thiếu head",k);continue}
  if(b.error||h.error)continue;
  const bs=new Map(b.all),hs=new Map(h.all);
  // non-genmac score invariance
  for(const [r,s] of bs){if(sup(r)!=="genmac"){ if(hs.get(r)!==s){nonG++;if(nonG<10)console.log("NONGENMAC score đổi",k,r,s,hs.get(r))}}}
  for(const [r,s] of hs){if(sup(r)!=="genmac"&&!bs.has(r)){nonG++;if(nonG<10)console.log("NONGENMAC mới",k,r)}}
  const bt=new Set(b.top),ht=new Set(h.top);
  const out=b.top.filter(r=>!ht.has(r)),inn=h.top.filter(r=>!bt.has(r));
  if(!out.length&&!inn.length){ if(JSON.stringify(b.top)!==JSON.stringify(h.top)||JSON.stringify(b.topScore)!==JSON.stringify(h.topScore))console.log("ĐỔI THỨ TỰ/ĐIỂM",k);continue}
  changed++;
  for(const r of inn){plus++;const sc=h.topScore[h.top.indexOf(r)];const isNew=!bs.has(r);
    const c=sup(r)!=="genmac"?"X-NCC-khác":isNew?(newRows.has(r)?"A-dòng-mới-GM_ROWS":"A?-dòng-mới-ngoài-GM_ROWS"):"A'-dòng-cũ-lên-top";
    cls[c]=(cls[c]||0)+1;rows.push([k,"+",c,bs.get(r)??"∅",sc,r])}
  for(const r of out){minus++;const sb=b.topScore[b.top.indexOf(r)];const inH=hs.has(r),sh=hs.get(r);
    let c;
    if(sup(r)!=="genmac")c="X-NCC-khác";
    else if(!inH)c="B-dòng-biến-mất(bảng cũ xoá/drop)";
    else if(sh===sb)c="C-còn-trong-head-điểm-bằng(đẩy khỏi trần/top)";
    else c="D-còn-trong-head-ĐIỂM-ĐỔI";
    cls[c]=(cls[c]||0)+1;rows.push([k,"-",c,sb,sh??"∅",r])}
}
console.log({changed,plus,minus,nonG});console.log(cls);
fs.writeFileSync(D+"/top30-soat.tsv",rows.map(r=>r.join("\t")).join("\n"));
