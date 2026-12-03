import fs from "fs";
const j=JSON.parse(fs.readFileSync(process.argv[2]));
const runs=[];for(const d of j){const r=d.data.result; if(r.sizes) r.sizes.forEach(s=>runs.push({id:d.id,size:String(s.kva||s.label),at:d.data.at,r:s.result})); else runs.push({id:d.id,size:"",at:d.data.at,r});}
const norm=s=>String(s||"").normalize("NFC").toLowerCase().replace(/\s+/g," ").trim();
const out=[];
for(const u of runs){const reqs=(u.r.requirements||[]);
 const codeOf=(it)=>reqs.find(q=>norm(q.item)===norm(it))?.code||"";
 (u.r.configs||[]).forEach((c,ci)=>{const ctl=c.controller||{};
  for(const x of c.checks||[]){ if(x.part!=="controller") continue;
   const code=x.code||codeOf(x.item);
   const base={id:u.id,size:u.size,at:u.at,cfg:ci+1,ctlMake:ctl.make||"",ctlModel:ctl.model||"",ctlSrc:ctl.src?.kind||"",fromMaker:!!ctl.fromMaker,code,item:x.item,req:x.requirement||""};
   const leaves=x.parts?.length?x.parts:[x];
   for(const p of leaves) out.push({...base,part:x.parts?.length?p.item:"",status:p.status,byCode:!!(p.byCode||x.byCode),offered:p.offered||"",sq:p.sourceQuote||"",fs:p.factSrc?`${p.factSrc.supplierId}:${p.factSrc.n}`:"",version:p.version||"",note:p.note||""});
  }});}
fs.writeFileSync(process.argv[3],JSON.stringify(out));
const cnt={};for(const o of out){const k=(o.code||"?")+"\t"+o.status;cnt[k]=(cnt[k]||0)+1;}
console.log(out.length);console.log(Object.entries(cnt).sort().map(x=>x.join("\t")).join("\n"));
