const fs=require("fs");const N=require("./newitems.json");
const norm=(s)=>String(s).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g,"");
const cells=(l)=>String(l).replace(/^\|\s*/,"").split("|").map(s=>s.trim());
const cnc={};const cn=(s)=>cnc[s]||(cnc[s]=JSON.parse(fs.readFileSync("wB/suppliers/cn/"+s+".json","utf8")));
const mdc={};const md=(s,n)=>{const f="wB/suppliers/sources/"+s+"/"+n+".md";return mdc[f]||(mdc[f]=fs.readFileSync(f,"utf8"));};
const tokOf=(c)=>[norm(c),...String(c).split(/[\/()\s,;]+/).map(norm)].filter(Boolean);
const RATING={prime:/prime|prp|\bpp\b/i,standby:/stand\s*-?\s*by|esp|\bsp\b|stby/i};
const res={ok:0,fail:0},fails=[],okSamples={},okList=[],weichaiZh=[];
for(const [doc,k,it] of N){ if(it.src.table==null||!it.ext||k!=="power_kwm")continue;
  const key=norm(doc.split(":")[1]),sup=it.src.supplierId,t=cn(sup).specTables[it.src.table],row=t.rows[it.src.row];
  const inMd=md(sup,it.src.n); const rawInMd=inMd.includes(it.raw);
  const rc=cells(row);let H=(t.header||[]).map(cells);if(H.length>1)H=H.map(r=>r.length===H[0].length-1?["",...r]:r);const hc=H.length===0?[]:H[0].map((_,j)=>H.map(r=>r[j]||"").join(" "));
  const why=[];
  // locate column
  let col=-1,mode="";
  const hdrHas=hc.findIndex(c=>tokOf(c).includes(key));
  if(hdrHas>=0&&rc.length===hc.length){col=hdrHas;mode="H";}
  else if(rc.some(c=>tokOf(c).includes(key))||norm(t.title||"").includes(key)){ // V / S
    mode=rc.some(c=>tokOf(c).includes(key))?"V":"S";
    col=rc.findIndex((c,j)=>j>0&&c.includes(it.raw)&&(hc.length===rc.length||hc.length===0)); if(col<0)col=rc.findIndex((c,j)=>j>0&&c.includes(it.raw));
  } else why.push("model-not-found");
  if(col<0&&!why.length)why.push("cell-not-found");
  let label="",cellTxt="";
  if(!why.length){cellTxt=rc[col];
    label=mode==="H"?rc[0]:(hc.length===rc.length?hc[col]:rc[0]);
    if(!cellTxt.includes(it.raw))why.push("raw-not-in-cell");
    const ctx=(rc.join(" ")+" "+hc.join(" ")+" "+(t.title||""));
    // number check
    const nums=(cellTxt.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
    if(!nums.includes(it.value.kwm))why.push("num-not-in-cell");
    // unit
    const unitCtx=label+" "+cellTxt+" "+(mode==="V"?"":"");
    const u=it.unit;
    const ucheck=u==="kWm"?/kwm/i.test(unitCtx+ctx):u==="kW"?/\bkw\b|kw\)|\(kw|kw\//i.test(unitCtx):u==="bhp"?/bhp/i.test(unitCtx):false;
    if(!ucheck)why.push("unit:"+u);
    if(it.cond&&it.cond.rating){const r=it.cond.rating;const rc2=(label+" "+rc.join(" ")+" "+hc.join(" "));if(!RATING[r].test(mode==="H"?label:(label+" "+rc.join(" ")+" "+hc[col]||"")))why.push("rating:"+r);
      const other=r==="prime"?"standby":"prime";if(RATING[other].test(label)&&!RATING[r].test(label))why.push("rating-conflict");}
    if(it.cond&&it.cond.rpm!=null){ if(!new RegExp("(?<![0-9])"+it.cond.rpm+"(?![0-9])").test(cellTxt+" "+rc.join(" ")+" "+label+" "+hc.join(" ")))why.push("rpm:"+it.cond.rpm);}
    if(it.cond&&it.cond.hz!=null){ if(!new RegExp("(?<![0-9])"+it.cond.hz+"\\s*hz","i").test(label+" "+rc.join(" ")+" "+(t.title||"")+" "+hc.join(" ")))why.push("hz:"+it.cond.hz);}
  }
  if(!rawInMd)why.push("raw-not-in-md");
  const key2=sup+"|"+mode;
  if(why.length){res.fail++;fails.push([doc,sup,it.src.n,it.src.table,it.src.row,why.join(","),it.raw,JSON.stringify(it.cond),it.unit,row.slice(0,140),(hc[col]||label)]);}
  else{okList.push(doc+"|"+it.cond.rating+"|"+(it.cond.hz??it.cond.rpm??"-")+"|"+it.cond.output+"|"+it.value.kwm+"|"+it.src.supplierId+":"+it.src.n+":"+it.src.table+":"+it.src.row);res.ok++;(okSamples[key2]||(okSamples[key2]=[])).push([doc,it.unit,JSON.stringify(it.cond),it.raw,label,row.slice(0,100)]);}
}
fs.writeFileSync("tbl-ok.json",JSON.stringify(okList));console.log(res);fs.writeFileSync("tblfails.json",JSON.stringify(fails));
for(const [k,v] of Object.entries(okSamples))console.log(k,v.length,JSON.stringify(v[Math.floor(v.length/2)]));
const g={};for(const f of fails){const q=f[1]+" "+f[5];g[q]=(g[q]||0)+1;}console.log(g);
