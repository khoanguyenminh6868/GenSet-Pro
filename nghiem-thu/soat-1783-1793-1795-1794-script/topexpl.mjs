// Giải thích MỖI dòng vào / ra top 30 bằng danh sách `all`: vào = dòng mới của NCC | dòng cũ tăng điểm (động cơ / đầu phát có bản ghi / fact mới); ra = bị đẩy (số ra = số vào).
// node topexpl.mjs <A> <B> <tree> <SUP> <recsA> <recsB> <mfA> <mfB> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const [,, fa, fb, tree, SUP, ra, rb, mfa, mfb, out]=process.argv;
process.env.GENBID_SPEC_NORM="1";
await import(pathToFileURL(path.resolve(tree,"suppliers/config-bot.mjs")).href);
const CAT=globalThis.GenbidCatalog;
const A=JSON.parse(fs.readFileSync(fa,"utf8")),B=JSON.parse(fs.readFileSync(fb,"utf8"));
const RA=JSON.parse(fs.readFileSync(ra,"utf8")),RB=JSON.parse(fs.readFileSync(rb,"utf8"));
const kk=x=>x.kind+"|"+x.u.n+"|"+x.u.line,sa=new Set(RA.map(kk));const newU=RB.filter(x=>!sa.has(kk(x)));
const newLines=new Set(newU.map(x=>CAT.keyOf(x.u.line))),newEng=new Set(newU.filter(x=>x.kind==="engines").map(x=>x.key)),newAlt=new Set(newU.filter(x=>x.kind==="alternators").map(x=>x.key));
const L=f=>new Map(JSON.parse(fs.readFileSync(f,"utf8")).__map);const MA=L(mfa),MB=L(mfb),chg=new Set();for(const [k,v] of MB)if(!MA.has(k)||JSON.stringify(MA.get(k))!==JSON.stringify(v))chg.add(k);
const rest=r=>r.split("|").slice(3).join("|");
const c={dâyChuyền:0,lượt:0,topĐổi:0,vào_dòngMớiNCC:0,vào_điểmTăng:0,vào_KHÁC:0,ra:0,ra_khôngBằngVào:0,topKhôngLàĐầu30CủaAll:0,điểmTopTăng:0,điểmTopGiảm:0};const rows=[];
for(const k of Object.keys(A)){const a=A[k],b=B[k];if(!a||!b||a.error||b.error)continue;c.lượt++;
  for(const x of [a,b]){const t=x.all.slice(0,x.top.length).map(r=>r[0]);if(JSON.stringify(t)!==JSON.stringify(x.top))c.topKhôngLàĐầu30CủaAll++;}
  const sa=new Set(a.top),sb=new Set(b.top);const ins=b.top.filter(r=>!sa.has(r)),outs=a.top.filter(r=>!sb.has(r));
  const sca=Object.fromEntries(a.top.map((r,i)=>[r,a.topScore[i]])),scb=Object.fromEntries(b.top.map((r,i)=>[r,b.topScore[i]]));
  for(const r of b.top)if(r in sca&&sca[r]!==scb[r]){if(scb[r]>sca[r])c.điểmTopTăng++;else c.điểmTopGiảm++;}
  if(JSON.stringify(a.top)!==JSON.stringify(b.top)||JSON.stringify(a.topScore)!==JSON.stringify(b.topScore))c.topĐổi++;
  if(ins.length!==outs.length){c.ra_khôngBằngVào++;rows.push([k,'SỐ VÀO ≠ SỐ RA','vào '+ins.length+' ra '+outs.length,'','',''].join('\t'));}
  const ma=new Map(a.all),mbs=new Map(b.all);
  const isDriver=(r)=>{const [sup,e,al]=r.split("|");if(!ma.has(r))return sup===SUP&&newLines.has(rest(r));return mbs.get(r)>ma.get(r)&&(chg.has("engine:"+e)||chg.has("alternator:"+al)||newEng.has(e)||newAlt.has(al));};
  const poolChanged=JSON.stringify(a.all)!==JSON.stringify(b.all)||a.dropped!==b.dropped;const topChanged=JSON.stringify(a.top)!==JSON.stringify(b.top)||JSON.stringify(a.topScore)!==JSON.stringify(b.topScore);
  if(topChanged&&!poolChanged){c.topĐổi_nhưngPoolKhôngĐổi=(c.topĐổi_nhưngPoolKhôngĐổi||0)+1;rows.push([k,"TOP ĐỔI NHƯNG all/dropped KHÔNG ĐỔI","","","",""].join("\t"));}
  if(!topChanged&&!poolChanged)c.yNguyênHoàn=(c.yNguyênHoàn||0)+1;
  const driver=b.top.some(isDriver);
  for(const r of ins){const [sup,e,al]=r.split("|");let w;
    if(!ma.has(r)){ if(sup===SUP&&newLines.has(rest(r)))w="dòng mới của NCC";else w="KHÁC: dòng mới không phải của NCC";}
    else if(ma.get(r)<b.all.find(x=>x[0]===r)[1]){ w=(chg.has("engine:"+e)||chg.has("alternator:"+al)||newEng.has(e)||newAlt.has(al))?"dòng cũ tăng điểm (động cơ/đầu phát có bản ghi hoặc fact mới)":"KHÁC: tăng điểm không rõ"; }
    else w="KHÁC: dòng cũ không đổi điểm mà vào top";
    if(w.startsWith("KHÁC")&&poolChanged){w=driver?"dây chuyền ranh top (trần hãng / mỗi động cơ / mỗi NCC): lượt có dòng mới hoặc tăng điểm trong top":"luật chọn top (trần hãng / mỗi động cơ / mỗi NCC) tính lại vì nhóm ứng viên của lượt có dòng mới / tăng điểm NGOÀI top";c.dâyChuyền++;}
    if(w==="dòng mới của NCC")c.vào_dòngMớiNCC++;else if(w.startsWith("dòng cũ"))c.vào_điểmTăng++;else if(!w.startsWith("dây chuyền"))c.vào_KHÁC++;
    rows.push([k,"VÀO",w,r.slice(0,170),b.top.indexOf(r)+1,scb[r]].join("\t"));}
  for(const r of outs){c.ra++;if(!mbs.has(r))c.ra_loạiKhỏiAll=(c.ra_loạiKhỏiAll||0)+1;rows.push([k,"RA",mbs.has(r)?"bị đẩy khỏi ranh 30 (số ra = số vào)":"dòng bị LOẠI khỏi ứng viên ở bên mới (all mất dòng này; xem allcmp: do fact mới của động cơ trái yêu cầu HSMT)",r.slice(0,170),a.top.indexOf(r)+1,sca[r]].join("\t"));}
}
console.log(JSON.stringify(c));fs.writeFileSync(out,"lượt\thướng\tgiải thích\tdòng\thạng\tđiểm\n"+rows.join("\n")+"\n");
