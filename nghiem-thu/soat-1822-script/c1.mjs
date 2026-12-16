import fs from "node:fs"; import {execFileSync} from "node:child_process";
const S="/tmp/claude-0/s/278245308256/scratchpad";
const src=fs.readFileSync(S+"/head/suppliers/catalog-text.mjs","utf8");
const a=src.indexOf("export const GM_ROWS"), b=src.indexOf("export const GM_H_COMMA");
const blk=src.slice(a,b).replace("export const GM_ROWS =","globalThis.__R =");
new Function(blk)(); const R=globalThis.__R["GENMAC_CG50Hz-Industrial"];
const raw=process.argv[2]; const pdf=fs.readFileSync(raw,"utf8").split("\n");
const own=fs.readFileSync(S+"/head/suppliers/sources/genmac/5001.md","utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1].split("\n");
const tok=s=>s.split(/[\s|]+/).filter(Boolean);
let bad=0,n=0;
for(const e of R){ n++; const inp=e.slice(0,-1), out=e[e.length-1];
  const find=(L)=>{for(let i=0;i<L.length;i++) if(inp.every((l,j)=>L[i+j]===l)) return i; return -1};
  const i1=find(pdf), i2=find(own);
  const t1=tok(inp.join(" ")).join(" "), t2=tok(out).join(" ");
  if(i1<0||i2<0||t1!==t2){bad++;console.log("BAD",i1,i2,t1===t2,inp[0].slice(0,50))}
  else {const c=pdf.slice(i1,i1+inp.length); }
}
console.log("entries",n,"bad",bad);
