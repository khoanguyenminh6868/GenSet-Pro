import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.GENBID_STD_ENGINE="0"; process.env.GENBID_STD_CTL="0"; process.env.GENBID_COMPOSED="1";
const [root, src] = process.argv.slice(2);
const B = await import(pathToFileURL(path.join(root, "suppliers/config-bot.mjs")).href);
const mkdir=(tag)=>{const d=path.join(path.dirname(src),path.basename(src)+"-"+tag);fs.rmSync(d,{recursive:true,force:true});fs.cpSync(src,d,{recursive:true});return d;};
const saved=JSON.parse(fs.readFileSync(path.join(src,"result.json"))); // agent result (đã check∘check? run-pack ghi result.json = checked2) 
const orig=JSON.parse(fs.readFileSync(path.join(src,"result.checked.json")));
const alt=JSON.parse(fs.readFileSync(path.join(src,"alt-fill.json")));
console.log("alt-fill:",alt.map(x=>`${x.model}:${x.sheet?.kva??x.kva}${x.rows?" rows":""}`).join(", "));
const run=(d,res)=>{fs.writeFileSync(path.join(d,"result.json"),JSON.stringify(res));const sup=JSON.parse(fs.readFileSync(path.join(d,"suppliers.json"),"utf8"));const r=B.checkDir(d,sup,[],JSON.parse(fs.readFileSync(path.join(d,"meta.json"),"utf8")).origin);return r;};
const show=(r)=>r.result.configs.map(c=>`#${c.rank} ${c.engine.model}: ${c.alternator?.model??"∅"}${c.alternator?.altFill?" ("+(c.alternator.altFill.sheet?.kva??c.alternator.kva)+" kVA, "+c.alternator.altFill.kind+")":""}`).join(" | ");
// agent result gốc: bỏ đầu phát code điền
const base=structuredClone(orig); for(const c of base.configs){ if(c.alternator?.altFill){ c.alternator=c.alternator.altFill.checksWas&&c.alternator.altFill.wasAlt?c.alternator.altFill.wasAlt:null; } }
// A: alt-fill chỉ ≤ 40, bỏ `rows`
{ const d=mkdir("A"); fs.writeFileSync(path.join(d,"alt-fill.json"),JSON.stringify(alt.filter(x=>(x.sheet?.kva??x.kva)<=40).map(({rows,...x})=>x))); const r=run(d,base); console.log("A (≤40 kVA, không rows):",show(r)); const r2=run(d,r.result); console.log("A lần 2 (lũy đẳng):",JSON.stringify(r2.result)===JSON.stringify(r.result)); }
// B: AI đặt từng ứng viên trong alt-fill vào DP024CAP (cần 43) và 4TNV98 (cần 40)
for(const m of alt){ const d=mkdir("B"); const res=structuredClone(base); for(const c of res.configs){ if(["DP024CAP","4TNV98"].includes(c.engine.model)) c.alternator={model:m.model,make:m.make,src:structuredClone(m.src)}; } const r=run(d,res); const row=r.result.configs.filter(c=>["DP024CAP","4TNV98"].includes(c.engine.model)).map(c=>`${c.engine.model}→${c.alternator?.model??"∅"}(${c.alternator?c.alternator.altFill?.sheet?.kva??c.alternator.kva:""})`).join(" ; "); console.log(`B AI đặt ${m.model} [${m.sheet?.kva??m.kva}] : ${row}`); }
