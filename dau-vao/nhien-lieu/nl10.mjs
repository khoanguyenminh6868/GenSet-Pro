import fs from "node:fs"; import { S, CAT, norm, nl, TYPELAB, cellsOf } from "./lib.mjs";
const act=S.filter(s=>s.status!=="incomplete"); const built=CAT.build(act); const eng=new Map(built.engines.map(e=>[e.key,e]));
const out=[]; 
for(const s of S){ if(s.role!=="engine_maker") continue;
  for(const [ti,t] of (s.specTables||[]).entries()){ const hdr=(t.header||[]).map(cellsOf); const rows=(t.rows||[]).map(cellsOf);
    const lab=rows.filter(c=>c.length>=2&&TYPELAB.test(nl(c[0]))); if(!lab.length) continue;
    // mô hình theo cột: dòng tiêu đề cuối có ≥2 ô mã
    const h=hdr.at(-1)||[]; const vals=lab[0].slice(1);
    for(let i=0;i<vals.length;i++){ const m=norm(h[i+1]||""); const single=t.title||""; const model= m&&CAT.isCode(m)? m : "";
      out.push({maker:s.id,n:t.n,ti,model,key:model?CAT.keyOf(model):"",val:norm(vals[i]),title:norm(single).slice(0,60),nval:vals.length}); } } }
console.log(out.length); const g=new Map(); for(const o of out){ g.set(o.maker+"|"+o.val.slice(0,30),(g.get(o.maker+"|"+o.val.slice(0,30))||0)+1);} console.log([...g].sort((a,b)=>b[1]-a[1]).slice(0,30));
const keyed=out.filter(o=>o.key&&/diesel/i.test(o.val)); const ks=new Set(keyed.map(o=>o.key)); let inCat=0, uses=0, others=new Set(), recFuel=0;
for(const k of ks){ const e=eng.get(k); if(!e) continue; inCat++; for(const u of e.uses){ uses++; others.add(u.supplierId); if(u.fuel) recFuel++; } }
console.log("khoá động cơ có khai diesel theo CỘT ở tờ hãng:",ks.size,"có trong catalog:",inCat,"uses",uses,"NCC",others.size,"uses đã có fuel:",recFuel);
fs.writeFileSync("out/nl-to-hang-cot.tsv","hang\tn\tbang\tmodel\tkhoa\tgia_tri\n"+out.map(o=>[o.maker,o.n,o.ti,o.model,o.key,o.val].join("\t")).join("\n")+"\n");
