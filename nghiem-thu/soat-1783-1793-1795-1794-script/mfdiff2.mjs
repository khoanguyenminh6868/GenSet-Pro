import fs from "node:fs";
const [a,b,sup]=process.argv.slice(2);
const L=f=>new Map(JSON.parse(fs.readFileSync(f,"utf8")).__map);
const A=L(a),B=L(b);
let keysChanged=0,lostItems=0,addedItems=0,addedOther=0,newKeys=0,newKeyItems=0;const bySup={},byKey={},ex=[];
const it=x=>JSON.stringify(x);
for(const [k,vb] of B){const va=A.get(k);
  if(!va){newKeys++;for(const x of vb){newKeyItems++;bySup[x.supplierId]=(bySup[x.supplierId]||0)+1;}continue;}
  if(it(va)===it(vb))continue;keysChanged++;
  const cnt=new Map();for(const x of vb){const s=it(x);cnt.set(s,(cnt.get(s)||0)+1);}
  for(const x of va){const s=it(x);if(cnt.get(s)>0)cnt.set(s,cnt.get(s)-1);else{lostItems++;if(ex.length<5)ex.push(["MẤT/ĐỔI",k,s.slice(0,200)]);}}
  for(const [s,c] of cnt)if(c>0){const x=JSON.parse(s);addedItems+=c;bySup[x.supplierId]=(bySup[x.supplierId]||0)+c;byKey[x.key]=(byKey[x.key]||0)+c;if(x.supplierId!==sup)addedOther+=c;}
}
let lostKeys=0;for(const k of A.keys())if(!B.has(k))lostKeys++;
console.log(a.split("mf-")[1],"→",b.split("mf-")[1],{khoáĐổi:keysChanged,khoáMới:newKeys,khoáMất:lostKeys,mụcMất_hoặc_đổi:lostItems,mụcThêm:addedItems,mụcThêmCủaNCCkhác:addedOther,mụcTrongKhoáMới:newKeyItems});
console.log("  theo NCC:",JSON.stringify(bySup));console.log("  theo trường:",JSON.stringify(byKey));for(const e of ex)console.log("  ",e.join(" | "));
