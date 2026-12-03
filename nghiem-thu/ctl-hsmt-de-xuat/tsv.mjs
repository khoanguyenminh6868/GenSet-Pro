import fs from "fs"; import {PROT} from "./prot.mjs";
const rows=JSON.parse(fs.readFileSync("ctlrows.json")), ev=JSON.parse(fs.readFileSync("eval-v.json")), L=JSON.parse(fs.readFileSync("leaves.json"));
const clean=s=>String(s||"").replace(/[\t\r\n]+/g," ").trim();
const out=["bang\tTBMT\tco_may/cfg\tBDK (khoa ban chuan)\tma\tmuc / phan yeu cau\ttrang thai\tket luan soat\tso la\tdong trich (datasheet / NCC)\tghi chu"];
// A: HSMT lines (label only, no HSMT text)
for(const r of rows){const T=r.item+" "+r.req+" "+r.quote; const pv=r.cats.includes("bao_ve")?PROT.filter(([k,re])=>re.test(T)).map(x=>x[0]).join("+"):""; out.push(["A-hsmt",r.id,r.repair?"sua-chua":"mua-moi","","",clean(r.item).slice(0,120),r.cats.join("+"),pv,"","",""].join("\t"));}
// B: agent-only verdicts (unique)
for(const x of ev){ if(x.status!=="met"&&x.status!=="not_met") continue; out.push(["B-dat",x.runs,"",x.key,x.code||"(cu)",clean(x.name).slice(0,120),x.status,x.verdict,x.n,clean(x.sq).slice(0,200),x.inSheet===false?"trich ngoai tai lieu hang (dong NCC)":""].join("\t"));}
// C: unclear leaves (all, not unique)
const tw=l=>/chưa chấm hết|Bản bộ điều khiển/.test(l.note);
const AG=new Set(["ctl_protection","ctl_alarm_log","ctl_measure","ctl_display_lang","other","ctl_type",""]);
for(const l of L){ if(!AG.has(l.code)||(l.status!=="unclear"&&l.status!=="confirm")) continue; out.push(["C-chua-ro",l.id+(l.size?"/"+l.size:""),"#"+l.cfg+"@"+l.at.slice(0,10),l.version||l.ctlModel,l.code||"(cu)",clean(l.part||l.item).slice(0,120),l.status,tw(l)?"ban-sao-BDK-NCC-chao (code khong cham)":"agent","1",clean(l.sq).slice(0,160),clean(l.note).slice(0,160)].join("\t"));}
fs.writeFileSync(process.argv[2],out.join("\n")+"\n"); console.log(out.length);
