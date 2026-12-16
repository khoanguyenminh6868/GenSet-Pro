import fs from "node:fs";
const S="/tmp/claude-0/s/941513275904/scratchpad/";
const A=JSON.parse(fs.readFileSync(S+"top/main.json","utf8")),B=JSON.parse(fs.readFileSync(S+"top/mrg.json","utf8"));
const rd=f=>fs.readFileSync(f,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
const g1=rd(S+"out/dmrg.gained.jsonl"),l1=rd(S+"out/dmrg.lost.jsonl");
const nk=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const newEng=new Set(g1.filter(r=>r.kind==="engine").map(r=>nk(r.model))),newAlt=new Set(g1.filter(r=>r.kind==="alternator").map(r=>nk(r.model)));
const chEng=new Set([...newEng]),chAlt=new Set([...newAlt]);
const c={lượt:0,dòngMới:0,dòngMới_NCCkhác:0,dòngMất:0,dòngMất_saonon:0,dòngMất_khác:0,điểmĐổi:0,điểmĐổi_giảiThích:0,điểmĐổi_KHÔNG:0,lượtĐổiAll:0};
const rows=[],deltas={},lostBy={},newBy={};
for(const id of Object.keys(A)){const a=A[id],b=B[id];c.lượt++;if(!a||!b||a.error||b.error)continue;
 const ma=new Map(a.all),mb=new Map(b.all);let ch=false;
 for(const [r,s] of mb){const [sup,e,al]=r.split("|");
  if(!ma.has(r)){ch=true;c.dòngMới++;newBy[sup]=(newBy[sup]||0)+1;if(sup!=="saonon"&&sup!=="senci"){c.dòngMới_NCCkhác++;rows.push([id,"DÒNG MỚI NCC KHÁC",r.slice(0,150),s].join("\t"))}}
  else if(ma.get(r)!==s){ch=true;c.điểmĐổi++;const d=s-ma.get(r);deltas[d]=(deltas[d]||0)+1;
    if(chEng.has(e)||chAlt.has(al))c.điểmĐổi_giảiThích++;else{c.điểmĐổi_KHÔNG++;rows.push([id,"ĐỔI ĐIỂM KHÔNG GIẢI THÍCH",r.slice(0,150),ma.get(r)+"→"+s].join("\t"))}}}
 for(const [r,s] of ma)if(!mb.has(r)){ch=true;c.dòngMất++;const sup=r.split("|")[0];lostBy[sup]=(lostBy[sup]||0)+1;if(sup==="saonon")c.dòngMất_saonon++;else{c.dòngMất_khác++;rows.push([id,"DÒNG MẤT NCC KHÁC",r.slice(0,150),s].join("\t"))}}
 if(ch)c.lượtĐổiAll++;}
console.log(JSON.stringify(c));console.log("Δ điểm:",JSON.stringify(deltas));console.log("mới theo NCC:",JSON.stringify(newBy),"mất theo NCC:",JSON.stringify(lostBy));
fs.writeFileSync(S+"out/allcmp2.tsv","lượt\tloại\tdòng\tchi tiết\n"+rows.join("\n")+"\n");console.log("dòng cần soát",rows.length);
