import fs from "node:fs";const D=process.argv[2];
const ls=d=>new Set(fs.readdirSync(d));const A=ls(D+"/std-base"),B=ls(D+"/std-head");
console.log("only base",[...A].filter(x=>!B.has(x)).length,"only head",[...B].filter(x=>!A.has(x)).length);
// strip table/row of genmac sources: recursive
const strip=(o)=>{if(Array.isArray(o))return o.map(strip);if(o&&typeof o==="object"){const r={};for(const k of Object.keys(o)){if((k==="table"||k==="row"||k==="hash"))continue;r[k]=strip(o[k])}return r}return o};
let diff=0,valdiff=[];
for(const f of A){if(!B.has(f))continue;const a=fs.readFileSync(D+"/std-base/"+f,"utf8"),b=fs.readFileSync(D+"/std-head/"+f,"utf8");if(a===b)continue;diff++;
 const sa=JSON.stringify(strip(JSON.parse(a))),sb=JSON.stringify(strip(JSON.parse(b)));if(sa!==sb)valdiff.push(f)}
console.log("byte diff",diff,"value diff",valdiff.length);console.log(valdiff.join("\n"));
