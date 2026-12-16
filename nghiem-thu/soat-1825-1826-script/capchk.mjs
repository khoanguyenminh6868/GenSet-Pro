import fs from "node:fs";
const [fa,fb,tsv]=process.argv.slice(2);
const A=JSON.parse(fs.readFileSync(fa)),B=JSON.parse(fs.readFileSync(fb));
const lines=fs.readFileSync(tsv,"utf8").split("\n").slice(1).map(l=>l.split("\t")).filter(r=>r[1]==="RA"||r[1]==="VÀO");
const sup=k=>k.split("|")[0], eng=k=>k.split("|")[1];
const res={};const un=[];
for(const [id,type,key,sa,sb,why] of lines){
  const b=B[id],a=A[id]; const top=b.top.map((k,i)=>[k,b.topScore[i]]);
  if(type==="RA" && why.startsWith("B3")){
    const s=Number(sb);
    const sameEng=top.filter(([k,v])=>eng(k)===eng(key)&&v>=s), sameSup=top.filter(([k,v])=>sup(k)===sup(key)&&v>=s);
    const minTop=Math.min(...b.topScore);
    let r;
    if(sameEng.length>=3) r="cap theo động cơ (>=3 dòng cùng động cơ điểm >= ở top nhánh)";
    else if(sameSup.length>=4) r="cap theo NCC (>=4 dòng cùng NCC điểm >=)";
    else if(top.length>=30&&s<=minTop) r="đáy top (điểm <= điểm thấp nhất của top 30 nhánh)";
    else r=null;
    if(!r){ un.push([id,type,key.slice(0,60),sa,sb,"top n="+top.length+" minTop="+minTop+" sameEng="+sameEng.length+" sameSup="+sameSup.length]); r="CHƯA GIẢI THÍCH (cap đơn giản)"; }
    res[r]=(res[r]||0)+1;
  }
}
console.log(JSON.stringify(res,null,1));un.forEach(u=>console.log("  ?",u.join(" | ")));
