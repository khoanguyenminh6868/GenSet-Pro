import fs from "fs"; import {C,conceptsOf} from "./concepts.mjs";
const L=JSON.parse(fs.readFileSync("leaves.json")), SH=JSON.parse(fs.readFileSync("sheet.json"));
const AG=new Set(["ctl_protection","ctl_alarm_log","ctl_measure","ctl_display_lang","other","ctl_type",""]);
const GEN=new Set(["cong_suat","tan_so","dien_ap","dong_dien","toc_do","che_do","man_hinh"]);
const keyOf=(l)=>{const m=(l.version||l.ctlModel||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 const t=[["DSE7320","DSE7320MKII"],["DEEPSEA7320","DSE7320MKII"],["DSE8610","DSE8610MKII"],["DSE6120","DSE6120MKIII"],["DEEPSEA6120","DSE6120MKIII"],["DSE6020","DSE6020MKII"],["DSE4520","DSE4520MKII"],["HGM6120CAN","HGM6120CAN"],["HGM6120U","HGM6120U"],["HGM6120N","HGM6120N"],["HGM6110","HGM6110N"],["HGM9510","HGM9510"],["AMF25","INTELILITE4AMF25"],["AMF9","INTELILITE4AMF9"],["MRS16","INTELILITE4MRS16"],["INTELIGENNTC","INTELIGENNTC"],["INTELIGEN","INTELIGENNTC"]];
 for(const [a,b] of t) if(m.includes(a)) return b; return null;};
const nz=s=>String(s||"").normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();
const uniq=new Map();
for(const l of L){ if(!AG.has(l.code)) continue; const name=l.part||l.item; const k=[keyOf(l),l.code,name,l.status,l.sq].join("¦"); const u=uniq.get(k)||{...l,name,key:keyOf(l),n:0,runs:new Set()}; u.n++; u.runs.add(l.id+(l.size?"/"+l.size:"")); uniq.set(k,u);}
const rows=[];
for(const u of uniq.values()){
 const all=conceptsOf(u.name+" "+(u.part?"":u.req)); const spec=all.filter(c=>!GEN.has(c[0])); const cs=spec.length?spec:all;
 const lines=u.key?(SH[u.key]||[]):[];
 const inSheet=u.sq? lines.some(x=>nz(x.line).includes(nz(u.sq).slice(0,60))) : null;
 const fits=(line)=>cs.length&&cs.every(c=>c[2].test(line));
 let auto="";
 if(u.status==="met"||u.status==="not_met"){ auto=!u.sq?"khong-trich":!cs.length?"?khai-niem":fits(u.sq)?"khop":"lech"; }
 const cand=(u.status!=="met"&&cs.length)? lines.filter(x=>fits(x.line)).slice(0,3).map(x=>`[${x.n}] ${x.line}`.slice(0,200)) : [];
 rows.push({key:u.key||"-",ctl:u.ctlModel,code:u.code,name:u.name,status:u.status,n:u.n,runs:[...u.runs].join(","),concepts:cs.map(c=>c[0]).join("+"),sq:u.sq,inSheet,auto,cand});
}
fs.writeFileSync("eval.json",JSON.stringify(rows));
const t={};for(const r of rows){const k=r.code+"\t"+r.status+"\t"+(r.auto||(r.cand.length?"sheet-co-dong":r.concepts?"sheet-khong":"?khai-niem"));t[k]=(t[k]||0)+1}
console.log(Object.entries(t).sort().map(x=>x.join("\t")).join("\n"));
