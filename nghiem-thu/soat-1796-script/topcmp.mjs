import fs from "node:fs";
const S="/tmp/claude-0/s/672950095270/";const o=S+"scratchpad/out/";
const a=JSON.parse(fs.readFileSync(o+"f-mb.json")),b=JSON.parse(fs.readFileSync(o+"f-head.json"));
const keys=Object.keys(a);let skipBoth=0,full=0,same=0,diff=0,err=0;const rows=["run\tloai\tdong\tdiem_cu\tdiem_moi"];const diffRuns=[];
const sk=(v)=>v&&v.skip;
for(const k of keys){const x=a[k],y=b[k];
 if(!y){console.log("thiếu head",k);continue}
 if(x.error||y.error){err++;continue}
 if(sk(x)&&sk(y)){skipBoth++;continue}
 if(sk(x)!==sk(y)){console.log("skip khác",k);continue}
 full++;
 const same1=JSON.stringify([x.top,x.topScore])===JSON.stringify([y.top,y.topScore]);
 if(same1){same++;continue}
 diff++;diffRuns.push(k);
 const xs=new Set(x.top),ys=new Set(y.top);
 const sx=Object.fromEntries(x.all),sy=Object.fromEntries(y.all);
 x.top.forEach((r,i)=>{if(!ys.has(r))rows.push([k,"RA",r,x.topScore[i],sy[r]??"(không còn trong pool)"].join("\t"))});
 y.top.forEach((r,i)=>{if(!xs.has(r))rows.push([k,"VÀO",r,sx[r]??"(không có trong pool cũ)",y.topScore[i]].join("\t"))});
 // thứ tự/điểm đổi dù cùng tập
 if(x.top.every(r=>ys.has(r))&&y.top.every(r=>xs.has(r)))rows.push([k,"ĐỔI-THỨ-TỰ/ĐIỂM","",x.topScore.join(","),y.topScore.join(",")].join("\t"));
}
console.log({runs:keys.length,skipBoth,full,same,diff,err});
fs.writeFileSync(S+"scratchpad/top30-diff.tsv",rows.join("\n")+"\n");
console.log(rows.length-1,"dòng đổi");console.log(rows.slice(0,40).join("\n"));
