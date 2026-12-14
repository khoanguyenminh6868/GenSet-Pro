import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.GENBID_INGEST_TOKEN_FILE ||= "/tmp/claude-0/s/438847628996/scratchpad/tok"; process.env.GENBID_STD_ENGINE="0"; process.env.GENBID_STD_CTL="0";
const root=process.argv[2];
const B = await import(pathToFileURL(path.join(root,"suppliers/config-bot.mjs")).href);
const dir="/tmp/claude-0/s/438847628996/scratchpad/spy-IB2600626251";
const sup=JSON.parse(fs.readFileSync(dir+"/suppliers.json","utf8")); const need=JSON.parse(fs.readFileSync(dir+"/need.json","utf8"));
const use=B.usableSuppliers(sup); const RT=B.sourceRatings(use); const makerAt=B.makerAltsAt?.(use,need); const makerList=B.makerAltsOf(use,[],{}).list||[];
const mkr=(n,power)=>({e:{key:"E"+n,model:"E"+n},u:{supplierId:"syn",n,genset:"G"+n,line:"| G"+n+" | E"+n+" |",power,specs:[]},a:null,ruled:[],score:10});
const DP=mkr(1,{prime:{kVA:43}});
const mkl=B.makerAltsAt?(kva)=>makerAt(kva):(kva)=>makerList;
const f=B.altFillOf({top:[DP],rows:[DP],need,makerList:makerAt?makerAt(need.kva):makerList,makerAt,RT,phase:3});
const list=f.cands.map(({why,...c})=>c);
console.log("list:",list.map(c=>c.model+":"+(c.sheet?.kva??c.kva)).join(", "), "| DP own:",JSON.stringify(f.targets[0]?.cands));
const P=[]; const u=DP.u, built={engines:[{key:"E1",model:"E1",uses:[u]}],alternators:[]};
for (const pick of ["TAL 042 E","LSA 42.3 S5","TAL 042 F"]) {
  const l = list.length? list : [];
  const cand=l.find(x=>x.model===pick);
  if(!cand){console.log("pick not in list:",pick);continue;}
  const cfg={rank:1,engine:{model:"E1",src:{kind:"catalog",supplierId:"syn",n:1,line:u.line}},alternator:{model:cand.model,make:cand.make,src:cand.src,...(cand.fromMaker?{fromMaker:true,kva:cand.kva,rating:cand.rating,options:cand.options}:{})},checks:[],gaps:[]};
  const r={requirements:B.altReqsOf([{item:"Đầu phát",requirement:"Công suất liên tục ≥ 40 kVA"},{item:"Tần số",requirement:"50 Hz"},{item:"Điện áp",requirement:"380/220V – 400/230V"}]),configs:[cfg]};
  process.env.GENBID_COMPOSED="1";
  B.makerAltFix(r,{RT,built,rowOf:()=>u,cap:{value:40,unit:"kVA"},problems:P,altFill:list});
  const c=r.configs[0]; console.log("problems:",JSON.stringify(P)); console.log("agent picked",pick,"(row needs 43) => kept:",c.alternator?.model,"label:",c.alternator?.label,"byCode:",c.alternator?.altFill?.byCode,"gaps:",(c.gaps||[]).map(g=>g.slice(0,80)).join(" // "));
}
