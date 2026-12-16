import fs from "node:fs";
const [a,b,fromN]=process.argv.slice(2);const A=JSON.parse(fs.readFileSync(a,"utf8")),B=JSON.parse(fs.readFileSync(b,"utf8"));
const strip=x=>{const u={...x.u};delete u.table;delete u.row;return JSON.stringify([x.kind,x.key,x.model,u]);};
const mapB=new Map();for(const x of B){const k=x.kind+"|"+x.u.n+"|"+x.u.line;(mapB.get(k)||[]).push(x);mapB.set(k,mapB.get(k)||[x]);}
let same=0,diff=[],lost=[];
const cnt=new Map();for(const x of B){const k=strip(x);cnt.set(k,(cnt.get(k)||0)+1);}
for(const x of A){const k=strip(x);if(cnt.get(k)>0){cnt.set(k,cnt.get(k)-1);same++;}else lost.push(x.kind+"|n"+x.u.n+"|"+x.u.line.slice(0,70));}
console.log("cũ",A.length,"mới",B.length,"giống nội dung (bỏ table/row):",same,"cũ không còn y nội dung:",lost.length);
for(const l of lost.slice(0,10))console.log("  lost",l);
