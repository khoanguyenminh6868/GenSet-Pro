import fs from "fs"; import {conceptsOf} from "./concepts.mjs";
const L=JSON.parse(fs.readFileSync("leaves.json"));
const AG=new Set(["ctl_protection","ctl_alarm_log","ctl_measure","ctl_display_lang","other","ctl_type",""]);
const GEN=new Set(["cong_suat","tan_so","dien_ap","dong_dien","toc_do","che_do","man_hinh"]);
const tw=l=>/chưa chấm hết|Bản bộ điều khiển/.test(l.note);
const keyOf=(l)=>{const m=(l.version||l.ctlModel||"").toUpperCase().replace(/[^A-Z0-9]/g,"");for(const [a,b] of [["7320","DSE7320MKII"],["8610","DSE8610MKII"],["6120M","DSE6120MKIII"],["DSE6120","DSE6120MKIII"],["DEEPSEA6120","DSE6120MKIII"],["4520","DSE4520MKII"],["HGM6120CAN","HGM6120CAN"],["HGM6120U","HGM6120U"],["HGM6120N","HGM6120N"],["HGM9510","HGM9510"],["AMF25","AMF25"],["AMF9","AMF9"],["MRS16","MRS16"],["APM403","APM403"],["POWERCOMMAND","PC1.2"]]) if(m.includes(a)) return b; return m||"?";};
const cOf=l=>{const all=conceptsOf(l.part||l.item);const sp=all.filter(c=>!GEN.has(c[0]));return (sp.length?sp:all).map(c=>c[0]).sort().join("+");};
const met=new Map();for(const l of L) if(AG.has(l.code)&&l.status==="met"){const k=keyOf(l)+"¦"+cOf(l); if(!met.has(k)) met.set(k,l);}
const u=L.filter(l=>AG.has(l.code)&&l.status==="unclear");
const c={twin:0,agent:0,agentMetElsewhere:0,before21:0,after21:0};const ex=[];
for(const l of u){ if(tw(l)){c.twin++;continue;} c.agent++; const k=keyOf(l)+"¦"+cOf(l); const m=met.get(k); if(m&&cOf(l)){c.agentMetElsewhere++; if(l.at<"2026-11-21")c.before21++; else c.after21++; ex.push(`${l.id}${l.size?"/"+l.size:""}#${l.cfg}@${l.at.slice(0,10)}\t${keyOf(l)}\t${l.part||l.item}\t<-dat o ${m.id}@${m.at.slice(0,10)}: ${m.sq.slice(0,80)}`);}}
console.log(c); fs.writeFileSync("unc-met-elsewhere.txt",ex.join("\n")); console.log(ex.filter(x=>!/DSE7320MKII/.test(x)).join("\n"));
