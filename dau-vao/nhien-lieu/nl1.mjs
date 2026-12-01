// Bước 1: mọi ô có chữ nhiên liệu trong specTables, xếp theo cách ghi, nối với bản ghi catalog. Chỉ đọc.
import fs from "node:fs";
import { S, CAT, norm, nl, TYPELAB, kindsOf, cellsOf } from "./lib.mjs";
const OUT = process.argv[2] || "out"; fs.mkdirSync(OUT,{recursive:true});
const KW = /diesel|柴油|gasoil|gasóleo|gasolio|gazole|gasoline|petrol|汽油|xăng|benzina|gasolina|\blpg\b|液化气|液化石油气|\bgpl\b|propane|natural[\s-]*gas|天然气|\bcng\b|\blng\b|(?<![\p{L}\p{N}_])ng(?![\p{L}\p{N}_])|methane|metano|燃气|煤层气|oil[\s-]*field\s*gas|associated\s*gas|asociated\s*gas|syngas|coal\s*gas|\bgas\b|bio-?gas|沼气|biomass\s*gas|\bhfo\b|heavy\s*fuel|fuel\s*oil|\bmdo\b|\bldo\b|380\s*cst|dual[\s-]*fuel|bi-?fuel|双燃料|hvo|hydrogen|氢气|ammonia|methanol|轻柴|0#|-10#/iu;
const KINDS = (t)=>{ const r=new Set(); const x=norm(t);
  if(/diesel|柴油|gasoil|gasóleo|gasolio|gazole|\bhvo\b|轻柴|0#|-10#|-35#/i.test(x)) r.add("diesel");
  if(/gasoline|\bpetrol\b|汽油|xăng|benzina|gasolina/i.test(x)) r.add("gasoline");
  if(/\blpg\b|液化气|液化石油气|\bgpl\b|propane/i.test(x)) r.add("lpg");
  if(/natural[\s-]*gas|天然气|\bcng\b|\blng\b|(?<![\p{L}\p{N}_])ng(?![\p{L}\p{N}_])|methane|metano|燃气|煤层气|oil[\s-]*field\s*gas|associated\s*gas|asociated\s*gas|syngas|coal\s*gas|\bgas\b/iu.test(x)) r.add("gas");
  if(/bio-?gas|沼气|biomass\s*gas/i.test(x)) r.add("biogas");
  if(/\bhfo\b|heavy\s*fuel|fuel\s*oil|\bmdo\b|\bldo\b|380\s*cst|180\s*cst|重油/i.test(x)) r.add("hfo");
  if(/dual[\s-]*fuel|bi-?fuel|双燃料/i.test(x)) r.add("dualfuel");
  if(/hydrogen|氢气|ammonia|methanol/i.test(x)) r.add("other");
  return [...r].sort().join("+"); };
const LABELISH = /model|型号|series|系列|genset|generator|发电机组|机组|engine|发动机|柴油机|燃气机|parameter|参数|specification|\bset\b|\btype\b|类型/i;
const GAS_UNIT = /m3\s*\/\s*(?:h|kwh|kw\.?h)|m³\s*\/\s*(?:h|kwh|kw\.?h)|nm3|nm³|m3\/kwh|立方/i;
const rows=[]; // ô nhiên liệu
const tabInfo=[];
let totalCells=0, totalTables=0;
for (const s of S) {
  const bdk = s.role==="controller_maker";
  const recs = bdk?[]:[...CAT.fromSupplier(s,[]),...CAT.gensetsOf(s,[])];
  const byT=new Map(); for(const o of recs){ if(!byT.has(o.table)) byT.set(o.table,[]); byT.get(o.table).push(o); }
  for (const [ti,t] of (s.specTables||[]).entries()) {
    totalTables++;
    const rs=byT.get(ti)||[]; const byRow=new Map(); for(const o of rs) if(o.row!=null){ if(!byRow.has(o.row)) byRow.set(o.row,[]); byRow.get(o.row).push(o); }
    const rowCount=(t.rows||[]).length;
    const hl=(t.header||[]); const rl=(t.rows||[]);
    const recFuels=[...new Set(rs.map(o=>o.fuel||"∅"))].join("/");
    const push=(cls,label,val,h,ri,line)=>{
      const kinds=KINDS(val); const rr = ri!=null && !h ? (byRow.get(ri)||[]) : [];
      let scope="không bản ghi", nrec=0;
      if (rr.length){ scope="dòng"; nrec=rr.length; } else if (rs.length){ scope="bảng"; nrec=rs.length; }
      rows.push({ncc:s.id,n:t.n,ti,cls,label,val:norm(val).slice(0,80),kinds,h:h?1:0,ri:ri??"",scope,nrec,rec_fuel:(rr.length?rr:rs).map(o=>o.fuel||"∅").filter((v,i,a)=>a.indexOf(v)===i).join("/"),dong:norm(line).slice(0,140),bdk:bdk?1:0});
    };
    // title
    const tk=KINDS(t.title||""); if(tk) push("T title","","title: "+(t.title||""),0,null,t.title||"");
    const lines=[...hl.map((l,i)=>({l,h:1,i})),...rl.map((l,i)=>({l,h:0,i}))];
    for(const {l,h,i} of lines){
      const cs=cellsOf(l);
      let lastLab=-1;
      cs.forEach((c,k)=>{
        const x=norm(c); if(!x) return; totalCells++;
        const lab=TYPELAB.test(nl(x));
        if(lab){ lastLab=k; }
        if(!KW.test(x) || lab) return;
        const kinds=KINDS(x); if(!kinds) return;
        if(/gas\s*feeding\s*model/i.test(x)){ rows.push({ncc:s.id,n:t.n,ti,cls:"N không phải nhiên liệu (Gas Feeding Model = kiểu nạp khí: Turbo Charged)",label:"",val:x,kinds:"",h:h?1:0,ri:i,scope:"",nrec:0,rec_fuel:"",dong:norm(l).slice(0,140),bdk:0}); return; }
        const prev=cs.slice(0,k).reverse().find(y=>norm(y));
        let cls;
        if(x.length>=160) cls="P văn xuôi (ô ≥160 ký tự)";
        else if(lastLab>=0 && TYPELAB.test(nl(cs[lastLab]))) cls="A nhãn nhiên liệu + giá trị cùng dòng";
        else if(/consum|\bcons\b|cons\.|tiêu hao|耗|油耗|efficien|\bg\/kw|\bl\/h|\bm3\/h|m³\/h|nm3|nm³/i.test(x) && x.length<90) cls="K nhãn tiêu hao / hiệu suất có chữ nhiên liệu (không là loại nhiên liệu)";
        else if(LABELISH.test(x) && (h || k===0 || /\b(?:model|型号)\b/i.test(x)) && !/[:：|]\s*\S/.test(x) && x.length<70) cls="L nhãn / tiêu đề cột có chữ nhiên liệu";
        else if(prev && /^(?:engine\s*(?:type|model|name)?|type|engine|cycle|thermodynamic cycle|working cycle|motor|型式|发动机|柴油机型式|机型|发动机类型|motore.*|engine\s*description|description|specification|power\s*source|prime\s*mover)$/i.test(nl(prev))) cls="D mô tả kiểu động cơ (ô giá trị sau nhãn Type/Engine/Cycle)";
        else cls="O ô khác có chữ nhiên liệu";
        push(cls, lastLab>=0?nl(cs[lastLab]):"", x, h, i, l);
      });
      // cột nhãn nhiên liệu trong header: giá trị theo dòng
      if(h){ cs.forEach((c,k)=>{ if(!TYPELAB.test(nl(c))) return; const n=cs.length;
        for(const [ri,r] of rl.entries()){ const rc=cellsOf(r); if(rc.length===n && norm(rc[k]) && KINDS(rc[k])) push("C cột nhãn nhiên liệu → ô theo dòng", nl(c), rc[k], 0, ri, r); } }); }
    }
    // dấu khí theo đơn vị m3/h
    const unitHit=[...hl,...rl.slice(0,3)].some(l=>GAS_UNIT.test(l));
    const litHit=[...hl,...rl.slice(0,3)].some(l=>/l\s*\/\s*h|lit(?:er|re)s?\s*\/\s*h|l\/hr|lph|升\s*\/\s*时/i.test(l));
    tabInfo.push({ncc:s.id,n:t.n,ti,title:t.title||"",nrec:rs.length,recFuels,unitGas:unitHit?1:0,unitL:litHit?1:0});
  }
}
console.error("bảng",totalTables,"ô",totalCells);
const keys=["ncc","n","ti","cls","label","val","kinds","h","ri","scope","nrec","rec_fuel","dong","bdk"];
fs.writeFileSync(OUT+"/nl-o.tsv", keys.join("\t")+"\n"+rows.map(r=>keys.map(k=>String(r[k]).replace(/\t|\n/g," ")).join("\t")).join("\n")+"\n");
fs.writeFileSync(OUT+"/nl-bang.tsv", Object.keys(tabInfo[0]).join("\t")+"\n"+tabInfo.map(r=>Object.values(r).map(v=>String(v).replace(/\t|\n/g," ")).join("\t")).join("\n")+"\n");
const m=new Map(); for(const r of rows){ const k=r.cls; const e=m.get(k)||{o:0,ncc:new Set(),t:new Set()}; e.o++; e.ncc.add(r.ncc); e.t.add(r.ncc+"|"+r.n+"|"+r.ti); m.set(k,e);}
for(const [k,e] of [...m].sort((a,b)=>b[1].o-a[1].o)) console.log(e.o,"ô;",e.ncc.size,"NCC;",e.t.size,"bảng |",k);
console.log("tổng ô nhiên liệu",rows.length);
const g=tabInfo.filter(t=>t.unitGas); console.log("bảng có đơn vị m³/h ở tiêu đề / 3 dòng đầu:",g.length,[...new Set(g.map(x=>x.ncc))].length,"NCC");
