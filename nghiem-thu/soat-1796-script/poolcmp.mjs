import fs from "node:fs";
const o="out/";const a=JSON.parse(fs.readFileSync(o+"f-mb.json")),b=JSON.parse(fs.readFileSync(o+"f-head.json"));
const FOC=new Set(fs.readFileSync("mf-diff.tsv","utf8").split("\n").filter(l=>l.startsWith("ADD")).map(l=>l.split("\t")[2].replace(/^engine:/,"")));
const engOf=(rk)=>rk.split("|")[1];
let unexpl=[],scoreUp=0,scoreDown=0,gone=0,newIn=0,runsChanged=0;const det=["run\tdong\tdoi\tcu\tmoi\tdong_co_bi_doi"];
for(const k of Object.keys(a)){const x=a[k],y=b[k];if(x.skip||y.skip||x.error)continue;
 const mx=new Map(x.all),my=new Map(y.all);let ch=false;
 for(const [r,s] of mx){const e=engOf(r);const t=my.get(r);
  if(t===undefined){gone++;ch=true;det.push([k,r,"RA-POOL",s,"",FOC.has(e)].join("\t"));if(!FOC.has(e))unexpl.push([k,r,"gone"]);}
  else if(t!==s){ch=true;(t>s?scoreUp++:scoreDown++);det.push([k,r,"ĐIỂM",s,t,FOC.has(e)].join("\t"));if(!FOC.has(e))unexpl.push([k,r,"score"]);}}
 for(const [r,s] of my) if(!mx.has(r)){newIn++;ch=true;det.push([k,r,"VÀO-POOL",'',s,FOC.has(engOf(r))].join("\t"));if(!FOC.has(engOf(r)))unexpl.push([k,r,"new"]);}
 if(ch)runsChanged++;}
console.log({runsChanged,scoreUp,scoreDown,gone,newIn,unexplained:unexpl.length});console.log(unexpl.slice(0,20));
fs.writeFileSync("pool-diff.tsv",det.join("\n")+"\n");
