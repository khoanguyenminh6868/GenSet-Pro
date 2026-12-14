import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.GENBID_INGEST_TOKEN_FILE ||= "/tmp/claude-0/s/438847628996/scratchpad/tok"; process.env.GENBID_STD_ENGINE="0"; process.env.GENBID_STD_CTL="0";
const root="/tmp/claude-0/s/438847628996/scratchpad/wt-new";
const B = await import(pathToFileURL(path.join(root,"suppliers/config-bot.mjs")).href);
const dir="/tmp/claude-0/s/438847628996/scratchpad/spy-IB2600626251";
const sup=JSON.parse(fs.readFileSync(dir+"/suppliers.json","utf8")); const need=JSON.parse(fs.readFileSync(dir+"/need.json","utf8"));
const use=B.usableSuppliers(sup); const RT=B.sourceRatings(use); const makerAt=B.makerAltsAt(use,need); const makerList=makerAt(need.kva);
console.log("makerList@40:",makerList.map(m=>m.model+":"+m.kva).join(", "));
const mk=(n,power,extra={})=>({e:{key:"E"+n,model:"E"+n},u:{supplierId:"syn",n,genset:"G"+n,line:"|x|",power,specs:[],...extra},a:null,ruled:[],score:10});
const cases={
 prime43:mk(1,{prime:{kVA:43,kW:34.4},standby:{kVA:46}}),
 stbyOnly:mk(2,{standby:{kVA:46}}),
 rated40:mk(3,{rated:{kVA:40}}),
 rated43:mk(4,{rated:{kVA:43}}),
 kw44:mk(5,{prime:{kW:44}}),
 kw44stby:mk(6,{standby:{kW:44}}),
 kw44pf85:mk(7,{prime:{kW:44}},{specs:[{key:"pf",value:"0.85"}]}),
 kw44pf1:mk(8,{prime:{kW:44}},{specs:[{key:"pf",value:"1"}]}),
 kw44pfcomma:mk(9,{prime:{kW:44}},{specs:[{key:"pf",value:"0,8 lagging"}]}),
 kw44pfbad:mk(10,{prime:{kW:44}},{specs:[{key:"pf",value:"400"}]}),
 kw30:mk(11,{prime:{kW:30}}),
 none:mk(12,{}),
 prime38kVA:mk(13,{prime:{kVA:38}}),
 kwPrimeAndStbyKva:mk(14,{prime:{kW:40},standby:{kVA:46}}),
};
for (const [k,r] of Object.entries(cases)) console.log(k, JSON.stringify(B.rowKvaNeed(r.u,{phase:3})), "| 1ph:", JSON.stringify(B.rowKvaNeed(r.u,{phase:1})));
const f=B.altFillOf({top:Object.values(cases),rows:Object.values(cases),need,makerList,makerAt,RT,phase:3});
for (const t of f.targets) console.log(t.genset,"need",t.need,"cands",JSON.stringify(t.cands),t.why||"");
// 1-phase row (rowPhaseOf)
const onePh=mk(20,{prime:{kW:20}},{specs:[{key:"phase",value:"1"}], line:"| single phase 1-phase |"}); console.log("rowPhaseOf:",JSON.stringify(B.rowPhaseOf(onePh.u)));
console.log("1ph row:",JSON.stringify(B.rowKvaNeed(onePh.u,{phase:3})));
// phase 1 HSMT => whole none
const f1=B.altFillOf({top:[cases.kw44],rows:[cases.kw44],need:{...need,phase:1},makerList,makerAt,RT,phase:1}); console.log("HSMT phase1:",JSON.stringify(f1.targets[0]?.cands),f1.why);
// altAuto determinism + not-overwrite: run altAuto twice on same cfg
const list=f.cands.map(({why,...c})=>c);
const mkcfg=(r)=>({rank:1,engine:{model:r.e.model,src:{kind:"catalog",supplierId:"syn",n:r.u.n,line:r.u.line}},alternator:null,checks:[],gaps:[]});
for (const nm of ["prime43","kw44","kw44pf85","kw30","rated40","none","kwPrimeAndStbyKva"]) {
  const r=cases[nm],c=mkcfg(r); const a=B.altAuto(c,list,{u:r.u,need,reqs:[],RT,sourcesDir:undefined}); const j1=JSON.stringify(c);
  const a2=B.altAuto(c,list,{u:r.u,need,reqs:[],RT}); const j2=JSON.stringify(c);
  console.log("altAuto",nm,a,c.alternator?.model,c.alternator?.altFill?.kva,JSON.stringify(c.alternator?.altFill?.conv),"| gaps:",c.gaps.map(g=>g.slice(0,90)).join(" // "),"| twice-same:",j1===j2);
}
