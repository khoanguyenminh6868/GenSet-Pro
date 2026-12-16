// Tự viết: so MỌI dòng của danh sách ứng viên (`all`) giữa hai lượt đo; giải thích từng dòng đổi (mới / mất / đổi điểm) bằng bản ghi mới hoặc khoá modelFacts đổi.
// node allcmp.mjs <A.json> <B.json> <tree> <SUP> <recsA> <recsB> <mfA> <mfB> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const [,, fa, fb, tree, SUP, ra, rb, mfa, mfb, out]=process.argv;
process.env.GENBID_SPEC_NORM="1";
await import(pathToFileURL(path.resolve(tree,"suppliers/config-bot.mjs")).href);
const CAT=globalThis.GenbidCatalog;
const A=JSON.parse(fs.readFileSync(fa,"utf8")),B=JSON.parse(fs.readFileSync(fb,"utf8"));
const RA=JSON.parse(fs.readFileSync(ra,"utf8")),RB=JSON.parse(fs.readFileSync(rb,"utf8"));
const kk=x=>x.kind+"|"+x.u.n+"|"+x.u.line,sa=new Set(RA.map(kk));
const newU=RB.filter(x=>!sa.has(kk(x)));const newLines=new Set(newU.map(x=>CAT.keyOf(x.u.line)));const newEng=new Set(newU.filter(x=>x.kind==="engines").map(x=>x.key)),newAlt=new Set(newU.filter(x=>x.kind==="alternators").map(x=>x.key));
const L=f=>new Map(JSON.parse(fs.readFileSync(f,"utf8")).__map);
const MA=L(mfa),MB=L(mfb),chg=new Set();
for(const [k,v] of MB){if(!MA.has(k)||JSON.stringify(MA.get(k))!==JSON.stringify(v))chg.add(k);}
const rest=r=>r.split("|").slice(3).join("|");
const cnt={lượt:0,lượtĐổi:0,dòngMới_dòngMớiCủaNCC:0,dòngMới_khác:0,dòngMất:0,điểmĐổi_factĐổi:0,điểmĐổi_KHÁC:0,điểmĐổi_tổng:0,điểmGiảm:0};const rows=[],deltas={};
for(const k of Object.keys(A)){const a=A[k],b=B[k];cnt.lượt++;if(!a||!b||a.error||b.error){if(JSON.stringify(a?.error)!==JSON.stringify(b?.error))rows.push([k,"LỖI","",""].join("\t"));continue;}
  const ma=new Map(a.all),mb=new Map(b.all);let ch=false;
  for(const [r,s] of mb){const [sup,e,al]=r.split("|");
    if(!ma.has(r)){ch=true;if(sup===SUP&&newLines.has(rest(r))){cnt.dòngMới_dòngMớiCủaNCC++;}else{cnt.dòngMới_khác++;rows.push([k,"DÒNG MỚI KHÔNG PHẢI DÒNG MỚI CỦA NCC",r.slice(0,160),"điểm "+s].join("\t"));}}
    else if(ma.get(r)!==s){ch=true;cnt.điểmĐổi_tổng++;const d=s-ma.get(r);deltas[d]=(deltas[d]||0)+1;if(d<0)cnt.điểmGiảm++;
      if(chg.has("engine:"+e)||chg.has("alternator:"+al)||newEng.has(e)||newAlt.has(al)||(sup===SUP&&newLines.has(rest(r))))cnt.điểmĐổi_factĐổi++;else{cnt.điểmĐổi_KHÁC++;rows.push([k,"ĐỔI ĐIỂM KHÔNG GIẢI THÍCH",r.slice(0,160),ma.get(r)+"→"+s].join("\t"));}}}
  for(const [r,s] of ma)if(!mb.has(r)){ch=true;cnt.dòngMất++;rows.push([k,"DÒNG MẤT",r.slice(0,160),"điểm "+s].join("\t"));}
  if(ch)cnt.lượtĐổi++;
  // đổi 'dropped'
  if(a.dropped!==b.dropped){rows.push([k,"đổi số dòng bị loại (dropped)",a.dropped+"→"+b.dropped,""].join("\t"));}
}
console.log(JSON.stringify(cnt));console.log("phân bố Δ điểm:",JSON.stringify(deltas));
fs.writeFileSync(out,"lượt\tloại\tdòng\tchi tiết\n"+rows.join("\n")+"\n");console.log("dòng ghi",rows.length);
