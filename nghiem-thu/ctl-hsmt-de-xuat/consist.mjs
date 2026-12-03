import fs from "fs"; import {C,conceptsOf} from "./concepts.mjs";
const L=JSON.parse(fs.readFileSync("leaves.json"));
const AG=new Set(["ctl_protection","ctl_alarm_log","ctl_measure","ctl_display_lang","other","ctl_type",""]);
const GEN=new Set(["cong_suat","tan_so","dien_ap","dong_dien","toc_do","che_do","man_hinh"]);
const keyOf=(l)=>{const m=(l.version||l.ctlModel||"").toUpperCase().replace(/[^A-Z0-9]/g,"");for(const [a,b] of [["7320","DSE7320MKII"],["8610","DSE8610MKII"],["6120M","DSE6120MKIII"],["DSE6120","DSE6120MKIII"],["DEEPSEA6120","DSE6120MKIII"],["4520","DSE4520MKII"],["HGM6120CAN","HGM6120CAN"],["HGM6120U","HGM6120U"],["HGM6120N","HGM6120N"],["HGM9510","HGM9510"],["AMF25","AMF25"],["AMF9","AMF9"],["MRS16","MRS16"],["APM403","APM403"],["POWERCOMMAND","PC1.2"]]) if(m.includes(a)) return b; return m||"?";};
const g=new Map();
for(const l of L){ if(!AG.has(l.code)||!l.part) continue; const all=conceptsOf(l.part); const sp=all.filter(c=>!GEN.has(c[0])); const cs=(sp.length?sp:all).map(c=>c[0]).sort().join("+"); if(!cs) continue;
 const k=keyOf(l)+"¦"+cs; const v=g.get(k)||{met:new Set(),unclear:new Set(),other:new Set(),ex:{}}; const run=`${l.id}${l.size?"/"+l.size:""}@${l.at.slice(0,10)}`;
 (v[l.status==="met"?"met":l.status==="unclear"?"unclear":"other"]).add(run); if(l.status==="met"&&!v.ex.met) v.ex.met=l.sq; if(l.status==="unclear"&&!v.ex.unc) v.ex.unc=l.part; g.set(k,v);}
let both=0,tot=0;const out=[];
for(const [k,v] of g){tot++; const mr=new Set([...v.met].map(x=>x.split("@")[0])), ur=new Set([...v.unclear].map(x=>x.split("@")[0]));
 if(v.met.size&&v.unclear.size){both++; out.push(`${k}\tdat: ${[...v.met].join(" ")}\tchua-ro: ${[...v.unclear].join(" ")}\tvd-trich-dat: ${String(v.ex.met).slice(0,90)}`);} }
console.log("nhom (BDK x y)",tot,"co ca dat lan chua ro",both);console.log(out.join("\n"));
