// Độ tin cậy: đối chiếu từng ô khai nhiên liệu với khai báo khác về CÙNG khoá động cơ (hãng động cơ, NCC khác, bảng khác), và với dấu khí / xăng của chính trang.
import fs from "node:fs";
import { S, CAT, norm, nl } from "./lib.mjs";
const OUT="out";
const rows=fs.readFileSync(OUT+"/nl-o.tsv","utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); const R=rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]])));
const kc=(k)=>{ const a=k.split("+").filter(Boolean); const has=(x)=>a.includes(x); const nd=a.filter(x=>x!=="diesel"&&x!=="hfo"&&x!=="dualfuel"&&x!=="other");
  if(has("dualfuel")) return "hai-nhiên-liệu"; if(has("diesel")&&nd.length) return "hỗn(diesel+khí/xăng)"; if(has("diesel")) return "diesel"; if(nd.length) return "khí/xăng"; if(has("hfo")) return "dầu nặng"; return "khác"; };
const tier={ "A":1, "C":1, "D":1, "L":2, "T":3, "O":4, "P":4 };
const sup=new Map(S.map(s=>[s.id,s]));
const tid=(r)=>`${r.ncc}|${r.n}|${r.ti}`;
// bảng -> khoá động cơ (kind engine) và genset
const tabEng=new Map(), tabHasRec=new Map();
for (const s of S) { if(s.status==="incomplete"||s.role==="controller_maker") continue;
  for (const o of [...CAT.fromSupplier(s,[]),...CAT.gensetsOf(s,[])]) { const k=`${o.supplierId}|${o.n}|${o.table}`; tabHasRec.set(k,(tabHasRec.get(k)||0)+1);
    if(o.kind==="engine" && o.model){ const e=tabEng.get(k)||new Set(); e.add(CAT.keyOf(o.model)); tabEng.set(k,e);} 
    if(o.fuel){ const k2=k+"|catfuel"; const e=tabEng.get(k2)||new Set(); e.add(o.fuel+"/"+o.fuelFrom); tabEng.set(k2,e); } } }
// khai báo theo bảng: tier, class letter, kc
const stmts=new Map(); // tid -> [{c, kc, val, label}]
for(const r of R){ if(r.bdk==="1") continue; const c=r.cls[0]; if(c==="N"||c==="K") continue; const k=kc(r.kinds||""); const a=stmts.get(tid(r))||[]; a.push({c,kc:k,val:r.val,kinds:r.kinds}); stmts.set(tid(r),a); }
// chỉ mục khoá động cơ -> khai báo (từ các bảng)
const byEng=new Map();
for(const [t,list] of stmts){ const es=tabEng.get(t); if(!es) continue; for(const e of es) for(const st of list){ if(st.c==="O"||st.c==="P") continue; const a=byEng.get(e)||[]; a.push({t,...st}); byEng.set(e,a);} }
// catalog fuel hiện có (khí / xăng / dual / diesel) làm khai báo tier 0
for(const [k,es] of tabEng){ if(!k.endsWith("|catfuel")) continue; const t=k.replace("|catfuel",""); const eng=tabEng.get(t); if(!eng) continue; for(const f of es){ const fu=f.split("/")[0]; const kcc= fu==="diesel"?"diesel":"khí/xăng"; for(const e of eng){ const a=byEng.get(e)||[]; a.push({t,c:f.endsWith("/T")?"T":"F",kc:kcc,val:f,kinds:fu}); byEng.set(e,a);} } }
const out=[]; const sum=new Map(); const conf=[];
// từng khai báo bảng (A,C,D,L,T) -> với từng khoá động cơ của bảng
const seenDecl=new Set();
for(const [t,list] of stmts){ const [ncc,n,ti]=t.split("|"); const es=tabEng.get(t);
  const byC=new Map(); for(const st of list){ if(st.c==="O"||st.c==="P") continue; const kk=st.c+"|"+st.kc; if(!byC.has(kk)) byC.set(kk,st);} 
  for(const [kk,st] of byC){ const cnt=list.filter(x=>x.c===st.c&&x.kc===st.kc).length;
    if(st.kc.startsWith("hỗn")||st.kc==="hai-nhiên-liệu"||st.kc==="khác"){ out.push({ncc,n,ti,cls:st.c,kc:st.kc,val:st.val,so_o:cnt,nkey:es?es.size:0,khop_manh:0,khop_yeu:0,mau_thuan_manh:0,mau_thuan_yeu:0,ket_luan:"không so (tiêu đề nêu cả diesel lẫn khí / hai nhiên liệu)"}); sum.set(st.c+"|"+st.kc+"|không so",(sum.get(st.c+"|"+st.kc+"|không so")||0)+1); continue; }
    let verdict="không có khoá động cơ", others=0, agree=0, disagree=0, sAg=0, sDg=0, wAg=0, wDg=0;
    if(es&&es.size){ const per=[]; for(const e of es){ const ref=(byEng.get(e)||[]).filter(x=>x.t!==t && x.t.split("|")[0]+"|"+x.t.split("|")[1]!==ncc+"|"+n && (x.c==="A"||x.c==="C"||x.c==="D"||x.c==="L"||x.c==="F"||x.c==="T")); 
        const refs=ref.filter(x=>x.kc!=="hỗn(diesel+khí/xăng)"&&x.kc!=="khác"&&x.kc!=="hai-nhiên-liệu");
        const strong=refs.filter(x=>"ACDF".includes(x.c)), weak=refs.filter(x=>"LT".includes(x.c));
        const sa=strong.filter(x=>x.kc===st.kc), sd=strong.filter(x=>x.kc!==st.kc), wa=weak.filter(x=>x.kc===st.kc), wd=weak.filter(x=>x.kc!==st.kc);
        per.push({e,n:refs.length,sa:sa.length,sd:sd.length,wa:wa.length,wd:wd.length,ex:sd[0]||wd[0]}); }
      sAg=per.reduce((a,b)=>a+b.sa,0); sDg=per.reduce((a,b)=>a+b.sd,0); wAg=per.reduce((a,b)=>a+b.wa,0); wDg=per.reduce((a,b)=>a+b.wd,0);
      others=sAg+sDg+wAg+wDg; agree=sAg+wAg; disagree=sDg+wDg;
      verdict = sDg>0 ? "mâu thuẫn (nguồn khai tường minh)" : wDg>0 ? "mâu thuẫn (chỉ tiêu đề trang / nhãn cột)" : sAg>0 ? "khớp (nguồn khai tường minh)" : wAg>0 ? "khớp (chỉ tiêu đề trang / nhãn cột)" : "không có gì để đối chiếu";
      if(disagree>0){ for(const p of per.filter(p=>p.sd+p.wd>0)) conf.push({decl:t,cls:st.c,kc:st.kc,val:st.val,eng:p.e,other:p.ex.t,ocls:p.ex.c,okc:p.ex.kc,oval:p.ex.val,manh:p.sd>0?"khai tường minh":"tiêu đề / nhãn cột"}); }
    }
    out.push({ncc,n,ti,cls:st.c,kc:st.kc,val:st.val,so_o:cnt,nkey:es?es.size:0,khop_manh:sAg,khop_yeu:wAg,mau_thuan_manh:sDg,mau_thuan_yeu:wDg,ket_luan:verdict});
    const sk=st.c+"|"+st.kc+"|"+verdict; sum.set(sk,(sum.get(sk)||0)+1);
  } }
console.log([...sum].sort());
const kk=["ncc","n","ti","cls","kc","val","so_o","nkey","khop_manh","khop_yeu","mau_thuan_manh","mau_thuan_yeu","ket_luan"];
fs.writeFileSync(OUT+"/nl-doi-chieu.tsv",kk.join("\t")+"\n"+out.map(r=>kk.map(c=>String(r[c]).replace(/\t/g," ")).join("\t")).join("\n")+"\n");
const ck=["decl","cls","kc","val","eng","other","ocls","okc","oval","manh"]; fs.writeFileSync(OUT+"/nl-mau-thuan.tsv",ck.join("\t")+"\n"+conf.map(r=>ck.map(c=>String(r[c]).replace(/\t/g," ")).join("\t")).join("\n")+"\n");
console.log("mâu thuẫn dòng",conf.length);
