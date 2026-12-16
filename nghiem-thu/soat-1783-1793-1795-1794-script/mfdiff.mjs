import fs from "node:fs";
const [a,b]=process.argv.slice(2);
const L=f=>{const j=JSON.parse(fs.readFileSync(f,"utf8"));return new Map(j.__map||[]);};
const A=L(a),B=L(b);let add=[],rem=[],chg=[];
for(const [k,v] of B){if(!A.has(k))add.push(k);else if(JSON.stringify(A.get(k))!==JSON.stringify(v))chg.push(k);}
for(const k of A.keys())if(!B.has(k))rem.push(k);
console.log(a.split("mf-")[1],"→",b.split("mf-")[1],": khoá",A.size,"→",B.size,"| thêm",add.length,"mất",rem.length,"đổi",chg.length);
console.log("  thêm mẫu:",add.slice(0,6).join(" ; "));console.log("  đổi mẫu:",chg.slice(0,6).join(" ; "));console.log("  mất mẫu:",rem.slice(0,6).join(" ; "));
for(const k of chg.slice(0,3)){const x=JSON.stringify(A.get(k)),y=JSON.stringify(B.get(k));let i=0;while(i<x.length&&x[i]===y[i])i++;console.log("   ",k,"\n     A:",x.slice(Math.max(0,i-60),i+160),"\n     B:",y.slice(Math.max(0,i-60),i+160));}
