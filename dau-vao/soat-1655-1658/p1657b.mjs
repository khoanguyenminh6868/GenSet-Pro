import fs from "node:fs";
const G=JSON.parse(fs.readFileSync("gfe-groups.json","utf8"));
const T=fs.readFileSync("pdf4c.tsv","utf8").split("\n").map(l=>l.split("\t")).filter(x=>x[0]==="gfe-nap-mot"||x[0]==="gfe-khac-so");
const up=T.map(x=>({kind:x[0],genset:x[3],engine:x[4],note:x[5]}));
const key=(s)=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,"");
const byGE=new Map(G.map(g=>[g.k,g]));
// find author groups in mine
const spOf=(s)=>`${s.key}|${s.build||""}|${s.value}|${s.unitCell||""}`;
const strict=(o)=>({genset:o.genset,power:JSON.stringify(o.power??null),freq:o.freq??null,brand:o.brand??"",engine:o.engine,alt:o.alt?JSON.stringify(o.alt):"",ctl:o.ctl?JSON.stringify(o.ctl):"",specs:(o.specs||[]).map(s=>JSON.stringify([s.key,s.build||"",s.value,s.unitCell||"",s.label])).sort().join("\n"),enc:(o.encSpecs||[]).map(s=>JSON.stringify([s.key,s.build||"",s.value,s.unitCell||"",s.label])).sort().join("\n")});
const num=(o)=>(o.rows||[]).join("\n").match(/\d+(?:[.,]\d+)?/g)?.sort().join(",")||"";
let rows=["kind\tgenset\tengine\tn_ban\ttac_gia_readSum\tdeepEqual_so\tkhac_chi_nhan\trows_so_khac\tchi_tiet"];
let miss=0;
for(const a of up){
  const g=[...byGE.values()].find(g=>g.k.split("|")[0]===key(a.genset).replace(/^/,"")&&true) ;
  const cand=G.filter(g=>g.items.some(x=>key(x.o.genset)===key(a.genset)&&key(x.o.engine)===key(a.engine)));
  if(!cand.length){ miss++; rows.push([a.kind,a.genset,a.engine,"?","","","","","KHÔNG THẤY NHÓM"].join("\t")); continue; }
  const items=cand[0].items;
  const parts=items.map(x=>strict(x.o));
  const fields=Object.keys(parts[0]);
  const diffF=fields.filter(f=>new Set(parts.map(p=>p[f])).size>1);
  // numbers-only difference of specs: compare without label
  const specNoLabel=items.map(x=>(x.o.specs||[]).map(spOf).sort().join(";"));
  const encNoLabel=items.map(x=>(x.o.encSpecs||[]).map(spOf).sort().join(";"));
  const numEq=new Set(specNoLabel).size===1&&new Set(encNoLabel).size===1&&diffF.filter(f=>f!=="specs"&&f!=="enc").length===0;
  const labelOnly=diffF.length>0&&numEq;
  const nr=new Set(items.map(num)).size>1;
  rows.push([a.kind,a.genset,a.engine,items.length,a.kind==="gfe-nap-mot"?"cùng":"khác:"+a.note,numEq?"cùng":"KHÁC:"+diffF.join("+"),labelOnly?"có":"",nr?"có":"",items.map(x=>x.url.slice(0,40)).join(" | ")].join("\t"));
}
fs.writeFileSync("p1657-groups.tsv",rows.join("\n"));
console.log("author groups",up.length,"not found in mine",miss);
const R=rows.slice(1).map(r=>r.split("\t"));
console.log("nap-mot",R.filter(r=>r[0]==="gfe-nap-mot").length,"-> mine deepEqual số:",R.filter(r=>r[0]==="gfe-nap-mot"&&r[5]==="cùng").length,"; KHÁC:",R.filter(r=>r[0]==="gfe-nap-mot"&&r[5]!=="cùng").length);
console.log("khac-so",R.filter(r=>r[0]==="gfe-khac-so").length,"-> mine KHÁC:",R.filter(r=>r[0]==="gfe-khac-so"&&r[5]!=="cùng").length,"; cùng:",R.filter(r=>r[0]==="gfe-khac-so"&&r[5]==="cùng").length);
console.log("nap-mot with rows-số-khác:",R.filter(r=>r[0]==="gfe-nap-mot"&&r[7]==="có").length, "label-only differences among nap-mot:",R.filter(r=>r[0]==="gfe-nap-mot"&&r[6]==="có").length);
for(const r of R.filter(r=>(r[0]==="gfe-nap-mot"&&(r[5]!=="cùng"))||(r[0]==="gfe-khac-so"&&r[5]==="cùng"))) console.log(r.join(" | "));
