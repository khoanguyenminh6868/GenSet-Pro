// Tự viết: so top 30 của hai lượt do-gop theo từng lượt; giải thích từng dòng vào / ra theo bản ghi mới của NCC.
// node topcmp.mjs <A.json> <B.json> <tree-for-keyOf> <supplierId|-> <recsA.json|-> <recsB.json|-> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const [,, fa, fb, tree, SUP, ra, rb, out]=process.argv;
process.env.GENBID_SPEC_NORM="1";
await import(pathToFileURL(path.join(tree,"suppliers/config-bot.mjs")).href);
const CAT=globalThis.GenbidCatalog;
const A=JSON.parse(fs.readFileSync(fa,"utf8")),B=JSON.parse(fs.readFileSync(fb,"utf8"));
let newLines=new Set(), newEng=new Set(), newAlt=new Set(), newGen=new Set();
if(SUP!=="-"){const RA=JSON.parse(fs.readFileSync(ra,"utf8")),RB=JSON.parse(fs.readFileSync(rb,"utf8"));
  const kk=x=>x.kind+"|"+x.u.n+"|"+x.u.line, sa=new Set(RA.map(kk));
  for(const x of RB){ if(sa.has(kk(x))) continue; newLines.add(CAT.keyOf(x.u.line)); if(x.kind==="engines")newEng.add(x.key); if(x.kind==="alternators")newAlt.add(x.key); }}
const keys=[...new Set([...Object.keys(A),...Object.keys(B)])];
const cnt={lượt:keys.length,y_nguyên:0,đổi:0,"đổi tập":0,"chỉ đổi thứ tự":0,"chỉ đổi điểm":0,"thiếu ở một bên":0,lỗi:0};
const rows=[], why={}; const bump=(k)=>why[k]=(why[k]||0)+1;
const sc=(x)=>Object.fromEntries((x.top||[]).map((r,i)=>[r,x.topScore?.[i]]));
for(const k of keys){const a=A[k],b=B[k]; if(!a||!b){cnt["thiếu ở một bên"]++;continue} if(a.error||b.error){cnt.lỗi++; if(JSON.stringify(a.error)!==JSON.stringify(b.error)) rows.push([k,"LỖI KHÁC",String(a.error||"").slice(0,80),String(b.error||"").slice(0,80)].join("\t")); continue}
  const ta=a.top||[],tb=b.top||[];
  if(JSON.stringify(ta)===JSON.stringify(tb)&&JSON.stringify(a.topScore)===JSON.stringify(b.topScore)){cnt.y_nguyên++;continue}
  cnt.đổi++;
  const sa=new Set(ta),sb=new Set(tb),ins=tb.filter(r=>!sa.has(r)),outs=ta.filter(r=>!sb.has(r));
  if(!ins.length&&!outs.length){ if(JSON.stringify([...ta].sort())===JSON.stringify([...tb].sort())&&JSON.stringify(ta)!==JSON.stringify(tb)&&JSON.stringify(sc(a))===JSON.stringify(sc(b))){cnt["chỉ đổi thứ tự"]++;rows.push([k,"đổi thứ tự (cùng tập, cùng điểm)","",""].join("\t"));} else {cnt["chỉ đổi điểm"]++;const d=ta.filter(r=>sc(a)[r]!==sc(b)[r]).slice(0,3).map(r=>r.split("|").slice(0,3).join("|")+" "+sc(a)[r]+"→"+sc(b)[r]).join(" ; ");rows.push([k,"đổi điểm/thứ tự",d,""].join("\t"));}continue}
  cnt["đổi tập"]++;
  const rest=r=>r.split("|").slice(3).join("|");
  const isNew=r=>SUP!=="-"&&r.split("|")[0]===SUP&&newLines.has(rest(r));
  const nIn=ins.filter(isNew).length;
  for(const r of ins){const [s,e,al]=r.split("|"); let w; if(isNew(r)) w="VÀO: dòng mới của NCC"; else if(SUP!=="-"&&s===SUP) w="VÀO: dòng NCC (không phải dòng mới) ?"; else if(newEng.has(e)||newAlt.has(al)) w="VÀO: động cơ/đầu phát có bản ghi mới (NCC khác)"; else w="VÀO: KHÔNG GIẢI THÍCH"; bump(w); rows.push([k,w,r.slice(0,200),"top "+(tb.indexOf(r)+1)+" | "+(b.topScore?.[tb.indexOf(r)]??"")].join("\t"));}
  for(const r of outs){const [s]=r.split("|"); let w; if(nIn>0&&ins.length>=outs.length) w="RA: bị đẩy khỏi ranh top 30 (có dòng mới vào)"; else if(nIn>0) w="RA: nhiều hơn số dòng mới vào ?"; else w="RA: KHÔNG GIẢI THÍCH"; bump(w); rows.push([k,w,r.slice(0,200),"top "+(ta.indexOf(r)+1)+" | "+(a.topScore?.[ta.indexOf(r)]??"")].join("\t"));}
}
console.log(JSON.stringify(cnt)); console.log(JSON.stringify(why,null,1));
fs.writeFileSync(out,"lượt\tloại\tdòng\tvị trí / điểm\n"+rows.join("\n")+"\n");
