// independent re-extraction of brochure rows; compare to PR items (ext, power_kwm, src.table==null)
const fs=require("fs");const N=require("./newitems.json");
const R="wB/suppliers/sources/";
const norm=(s)=>String(s).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g,"");
const L=(sup,n)=>fs.readFileSync(R+sup+"/"+n+".md","utf8").split("\n");
const numTok=(t)=>/^\d[\d,]*(\.\d+)?$/.test(t);
const have=new Map();const rpmOf=(it)=>it.cond.rpm??(it.cond.hz===50?1500:it.cond.hz===60?1800:undefined); // sup|n -> Set of "key|rating|kwm|rpm-or-hz"
for(const [d,k,it] of N){if(it.src.table!=null||k!=="power_kwm"||!it.ext)continue;const kk=it.src.supplierId+"|"+it.src.n;(have.get(kk)||have.set(kk,new Set()).get(kk)).add([norm(d.split(":")[1]),it.cond.rating,it.value.kwm,(it.src.supplierId==="baudouin"?rpmOf(it):(it.cond.hz??it.cond.rpm)),it.cond.output??""].join("|"));}
const exp=new Map();const add=(kk,model,rating,kwm,x,out)=>{ if(kwm==null||isNaN(kwm))return;(exp.get(kk)||exp.set(kk,new Set()).get(kk)).add([norm(model),rating,Number(String(kwm).replace(/,/g,"")),x,out].join("|"));};
const restOf=(l,model)=>{const i=l.indexOf(model);return l.slice(i+model.length).trim().split(/\s+/);};
// HD 7001
{const kk="hd-hyundai-infracore|7001";const ls=L("hd-hyundai-infracore",7001);
 ls.forEach((l,i)=>{ if(i<160)return; const m=l.match(/^\s*(?:\S+\s{2,})?((?:DP|DV|GV|DL|DX|DE)[\w-]+)\*?\s/)||l.match(/^\s*(?:\S+\s+)?((?:DP|DV|GV|DL|DX|DE)[\w-]+)\*?\s{2,}/); if(!m)return;
   const toks=restOf(l,m[1]).filter(t=>numTok(t)||t==="-");const last=toks.slice(-12);if(last.length<12)return; const v=last.slice(0,4);
   const sl=["standby","prime","standby","prime"],hz=[50,50,60,60];v.forEach((x,j)=>{if(x!=="-")add(kk,m[1],sl[j],x,hz[j],"gross");});});}
// HD 7002: "DP023CAP L3 TI 1.8 90 x 94 30 / 27 / 19 38 / 34 / 24"
{const kk="hd-hyundai-infracore|7002";const ls=L("hd-hyundai-infracore",7002);
 ls.forEach(l=>{const m=l.match(/^\s*(?:\S+\s+)?((?:DP|DV|GV|DL|DX|DE)[\w-]+)\*?\s+/);if(!m)return;const mm=[...l.matchAll(/(\d[\d.]*)\s*\/\s*(\d[\d.]*)\s*\/\s*(\d[\d.]*)/g)];if(mm.length<1)return;const two=mm.length>1;
   const pos=l.indexOf(mm[0][0]);const only1500=!two&&l.slice(pos+mm[0][0].length).trim().startsWith("-");const only1800=!two&&!only1500;
   if(two||only1500){add(kk,m[1],"standby",mm[0][1],1500,"");add(kk,m[1],"prime",mm[0][2],1500,"");} if(two){add(kk,m[1],"standby",mm[1][1],1800,"");add(kk,m[1],"prime",mm[1][2],1800,"");} else if(only1800){add(kk,m[1],"standby",mm[0][1],1800,"");add(kk,m[1],"prime",mm[0][2],1800,"");}});}
{const kk="mitsubishi-engines|7001";const ls=L("mitsubishi-engines",7001);
 ls.forEach(l=>{const m=l.match(/^\s*(\S+)\s+(\d[\d,.]*)\s+(\d[\d,.]*)\s+(\d[\d,.]*)\s+(\d[\d,.]*)\s+(\d{3,4})\s+(50|60)\s*$/);if(!m)return;
   add(kk,m[1],"standby",m[2],Number(m[6]),"");add(kk,m[1],"prime",m[4],Number(m[6]),"");});}
// Baudouin 7001..7007
for(const n of [7001,7002,7003,7004,7005,7006,7007]){const kk="baudouin|"+n;const ls=L("baudouin",n);let sec=null;
 ls.forEach((l,i)=>{ if(/50HZ\/60HZ\s+UNREGULATED/.test(l))sec="cop";else if(/50HZ\/60HZ\s+REGULATED/.test(l))sec="reg";else if(/LEAN BURN/.test(l))sec="gas";else if(/50HZ UNREGULATED/.test(l))sec="u50";else if(/60HZ UNREGULATED/.test(l))sec="u60";else if(n>7001)sec="spec";
   const m=l.match(/^\s*(\d{1,2}M\d{2}\S+)\s+(.*)$/);if(!m||!sec)return;const t=m[2].trim().split(/\s+/);
   let rpmI=-1;t.forEach((x,j)=>{if(/^(1500|1800)$/.test(x))rpmI=j;});if(rpmI<0)return;const rpm=Number(t[rpmI]);
   if(sec==="cop"||sec==="gas"){ if(t[1]&&numTok(t[1]))add(kk,m[1],"prime",t[1],rpm,"gross"); }
   else { if(numTok(t[0]))add(kk,m[1],"standby",t[0],rpm,"gross"); if(numTok(t[1]))add(kk,m[1],"prime",t[1],rpm,"gross"); }});}
// compare
for(const [kk,hs] of have){const es=exp.get(kk)||new Set();
  // hz/rpm slot: for HD7001 hz, others rpm; compare ignoring field x by normalizing both to key|rating|kwm|x
  const miss=[...hs].filter(x=>!es.has(x));
  console.log(kk,"items",hs.size,"expectedRows",es.size,"items-not-in-expected",miss.length,JSON.stringify(miss.slice(0,8)));}
// Perkins 7001 (Net engine output Prime kW | Standby kW)
{const kk="perkins|7001";const ls=L("perkins",7001);let hz=null;
 ls.forEach(l=>{ const h=l.match(/^\s*(50|60)\s*Hz\b/);if(h)hz=Number(h[1]);
   const m=l.match(/^\s*(?:\d+(?:\.\d+)?\s+)?(\d{3,4}[A-Z]?-?[A-Z0-9]*[A-Z]\w*)\s{2,}(.*)$/);if(!m||!hz)return;
   const t=m[2].trim().split(/\s+/);const a=t.findIndex(x=>x==="-"||/\+/.test(x));if(a<0)return;
   const pr=t[a+1],sb=t[a+2];
   if(pr&&numTok(pr))add(kk,m[1],"prime",pr,hz,"net");if(sb&&numTok(sb))add(kk,m[1],"standby",sb,hz,"net");});
 const hs=have.get(kk),es=exp.get(kk)||new Set();const miss=[...hs].filter(x=>!es.has(x));console.log(kk,"items",hs.size,"expected",es.size,"miss",miss.length,JSON.stringify(miss.slice(0,10)));}
