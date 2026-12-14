import fs from "node:fs";
const d=process.argv[2]; const f=JSON.parse(fs.readFileSync(`${d}/fill-all.json`)); const rows=JSON.parse(fs.readFileSync(`${d}/rows-noalt.json`)); const need=JSON.parse(fs.readFileSync(`${d}/need.json`));
const byKey=new Map(); // altRowKey = sup|n|engkey|gensetkey — match by sup,n,engine,genset loosely
const norm=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const rowOf=(t)=>rows.find(r=>r.sup===t.supplierId&&r.n===t.n&&norm(r.eng)===norm(t.engine)&&norm(r.genset)===norm(t.genset));
const cand=new Map(f.cands.map(c=>[c.model,c]));
let stats={targets:f.targets.length,withCands:0,empty:0,skip:0,viol:[],tol:[],conv:[],unmatched:0,rated:0,kWonly:0,noPower:0,mism:[]};
const hsmt=need.kva;
for(const t of f.targets){
  const r=rowOf(t); if(!r){stats.unmatched++;continue;}
  const p=r.power||{}; let own=null,why="";
  const kvas=Object.entries(p).filter(([,v])=>v?.kVA>0);
  if(p.prime?.kVA>0){own=p.prime.kVA;why="prime";}
  else if(kvas.length){own=Math.max(...kvas.map(([,v])=>v.kVA));why="max "+kvas.map(([l])=>l).join("/"); if(kvas.length===1&&kvas[0][0]==="rated")stats.rated++;}
  else { const kws=Object.entries(p).filter(([,v])=>v?.kW>0); if(kws.length){ stats.kWonly++; if(r.ph?.phase===1||need.phase===1){ if(t.cands?.length) stats.viol.push({t:t.genset,why:"1 pha kW only has cands"}); stats.skip++; continue;} const kw=p.prime?.kW>0?p.prime.kW:Math.max(...kws.map(([,v])=>v.kW)); const pf=(r.specs.find(s=>s.key==="pf"&&Number(String(s.value).replace(",",".").match(/0\.\d+|^1$/)?.[0])>0)); const pfv=pf?Number(String(pf.value).replace(",",".").match(/0\.\d+|^1$/)[0]):0.8; own=Number((kw/pfv).toFixed(1)); why=`kW ${kw}/${pfv}`; if(!t.conv) stats.conv.push({g:t.genset,own,note:"no conv field"}); else if(Math.abs(t.conv.pf-pfv)>1e-9||t.conv.kW!==kw) stats.conv.push({g:t.genset,own,conv:t.conv,pfv,kw}); } else {stats.noPower++;} }
  const need2=Math.max(hsmt, own??0);
  if(Math.abs(need2-(t.need??-1))>0.051) stats.mism.push({g:t.genset,eng:t.engine,mine:need2,code:t.need,why,codeWhy:t.kvaWhy});
  if(!t.cands?.length){stats.empty++;continue;} stats.withCands++;
  for(const m of t.cands){ const c=cand.get(m); const k=c?.sheet?.kva ?? c?.kva;
    if(!(k>=need2-0.5)) stats.viol.push({g:t.genset,eng:t.engine,need:need2,cand:m,k});
    else if(k<need2-1e-9) stats.tol.push({g:t.genset,eng:t.engine,need:need2,cand:m,k});
    const lab=c?.sheet?.label||c?.rating||""; if(c?.fromMaker && !/50 Hz, 3 pha/.test(lab)) stats.viol.push({g:t.genset,cand:m,lab});
  }
}
console.log(JSON.stringify({...stats,viol:stats.viol.slice(0,20),violN:stats.viol.length,tolN:stats.tol.length,tol:stats.tol.slice(0,12),conv:stats.conv.slice(0,10),mism:stats.mism.slice(0,15),mismN:stats.mism.length},null,0));
