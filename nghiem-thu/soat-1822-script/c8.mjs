import fs from "node:fs";const D="/tmp/claude-0/s/278245308256/scratchpad";
const B=JSON.parse(fs.readFileSync(D+"/gop-base.json","utf8")),H=JSON.parse(fs.readFileSync(D+"/gop-head.json","utf8"));
const sup=k=>k.split("|")[0];let n=0;const eng=new Set();
for(const k of Object.keys(B)){const bs=new Map(B[k].all),hs=new Map(H[k].all);
 for(const [r,s] of bs) if(sup(r)!=="genmac"&&hs.get(r)!==s){n++;eng.add(r.split("|")[1]);console.log(k,sup(r),r.split("|")[1],s,"->",hs.get(r),"top base?",B[k].top.includes(r),"top head?",H[k].top.includes(r))}}
console.log(n,[...eng]);
// order check of common top rows
let ord=0,sc=0;for(const k of Object.keys(B)){const b=B[k].top,h=H[k].top;const c=b.filter(r=>h.includes(r)),d=h.filter(r=>b.includes(r));if(JSON.stringify(c)!==JSON.stringify(d)){ord++;console.log("thứ tự chung khác",k)}
 for(const r of c){if(B[k].topScore[b.indexOf(r)]!==H[k].topScore[h.indexOf(r)])sc++}}
console.log("lượt đổi thứ tự dòng chung",ord,"dòng chung đổi điểm",sc);
// count of top lengths
console.log("top len",new Set(Object.values(B).map(v=>v.top.length)));
