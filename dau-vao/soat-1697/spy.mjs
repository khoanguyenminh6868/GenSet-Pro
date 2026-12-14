import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [root,key,out]=process.argv.slice(2);
process.env.GENBID_INGEST_TOKEN_FILE ||= "/tmp/claude-0/s/438847628996/scratchpad/tok";
const B = await import(pathToFileURL(path.join(root,"suppliers/config-bot.mjs")).href);
const get = async (c)=>(await (await fetch(`https://genset-pro-web.vercel.app/api/requests?kind=docs&coll=${c}&id=${key}`,{headers:{Authorization:"Bearer dummy"}})).json())[0]?.data;
const req=await get("configreq"); fs.mkdirSync(out,{recursive:true});
await B.prep(key,out,{bidName:req.bidName,origin:req.origin});
const spy=globalThis.__spy; console.log("spy calls",spy?.length);
const s=spy.at(-1);
// slim dump: all rows without alternator
const rows=s.rows.filter(r=>r.e?.key&&r.u&&!r.a?.model);
console.log("rows",s.rows.length,"no-alt rows",rows.length,"top",s.top.length, "need",JSON.stringify(s.need), "phase",s.phase);
globalThis.__S=s;
// 1) all no-alt rows as targets
const f=B.altFillOf({top:rows,rows:s.rows,need:s.need,makerList:s.makerList,makerAt:s.makerAt,RT:s.RT,sourcesDir:s.sourcesDir,phase:s.phase,max:3});
fs.writeFileSync(path.join(out,"fill-all.json"),JSON.stringify(f,null,1));
fs.writeFileSync(path.join(out,"rows-noalt.json"),JSON.stringify(rows.map(r=>({n:r.u.n,sup:r.u.supplierId,genset:r.u.genset,eng:r.e.model,power:r.u.power,specs:(r.u.specs||[]).filter(x=>x.key==="pf"||x.key==="phase"),line:r.u.line,score:r.score,ruled:r.ruled,ph:B.rowPhaseOf?.(r.u)}))));
// also write rows data used by independent check
console.log("targets",f.targets.length,"cands",f.cands.length,"general",f.general);
fs.writeFileSync(path.join(out,"need.json"),JSON.stringify(s.need));
