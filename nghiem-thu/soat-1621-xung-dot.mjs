import path from "node:path"; import fs from "node:fs"; import { pathToFileURL } from "node:url";
const D=path.resolve(process.argv[2]);
const {loadSide}=await import(pathToFileURL(path.join(D,"suppliers/spec-diff.mjs")).href);
const side=loadSide(D);const N=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const num0=v=>{const m=String(v).replace(/：/g,":").replace(",",".").match(/\d+(?:\.\d+)?/);return m?+m[0]:null;};
const F=["cyl","disp","compr","bore"];
let CUR="";const num=(v)=>{let x=num0(v);if(x==null)return null;if(CUR==="disp"&&(/cc|ml/i.test(String(v))||x>300))x=x/1000;return x;};
const byKey=new Map(); // key|field -> [{src,val,sheet}]
for(const s of side.S)for(const r of side.C.fromSupplier(s)){if(r.kind!=="engine")continue;const k=N(r.model);
 for(const sp of r.specs||[])if(F.includes(sp.key)){const kk=k+"|"+sp.key;if(!byKey.has(kk))byKey.set(kk,[]);byKey.get(kk).push({src:`${s.id}#${r.n}`,v:String(sp.value).trim(),sheet:s.id==="keypower"&&r.n>=1001});}}
const out=[["khoá","thông số","giá trị tờ keypower","các nguồn khác (NCC#n: giá trị)","kết luận"]];let n=0,diff=0,same=0,only=0;
for(const [kk,arr] of byKey){const sh=arr.filter(a=>a.sheet);if(!sh.length)continue;const ot=arr.filter(a=>!a.sheet);n++;
 if(!ot.length){only++;continue;}
 const f=kk.split("|")[1];CUR=f;let conflict=false;const eq=(a,b)=>{const x=num(a.v),y=num(b.v);if(f==="bore")return a.v.replace(/\s/g,"").replace(/[×*xX\/]/g,"x").replace(/mm/i,"")===b.v.replace(/\s/g,"").replace(/[×*xX\/]/g,"x").replace(/mm/i,"");if(x==null||y==null)return a.v===b.v;const tol=f==="cyl"?0:Math.max(0.011*Math.max(x,y),f==="compr"?0.06:0.011);return Math.abs(x-y)<=tol;};
 for(const a of sh)if(!ot.some(b=>eq(a,b)))conflict=true;
 if(conflict){diff++;out.push([kk.split("|")[0],f,[...new Set(sh.map(a=>a.src+": "+a.v))].join("; "),[...new Set(ot.map(a=>a.src+": "+a.v))].join("; "),"LẺ LOI"]);}else same++;}
fs.writeFileSync(process.argv[3],out.map(r=>r.join("\t")).join("\n"));
console.log({khoáXthôngSốCóTờKeypower:n,chỉTờKeypowerGhi:only,cóNguồnKhác:n-only,trùng:same,KHÁC:diff});
