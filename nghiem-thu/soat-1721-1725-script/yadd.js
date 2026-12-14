const a=require("./dM.json"),b=require("./dB.json"),fs=require("fs");
const st=JSON.stringify;const A=new Map(a.map(d=>[d.id,d]));
const norm=(s)=>String(s).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g,"");
const cells=(l)=>String(l).replace(/^\|\s*/,"").split("|").map(s=>s.trim());
const idOf=(it)=>st([it.value,it.unit??null,it.cond??null]);
const tokOf=(c)=>[norm(c),...String(c).split(/[\/()\s,;]+/).map(norm)].filter(Boolean);
let tot=0,okc=0;const bad=[];
for(const db of b){ if(db.part!=="engine")continue;const da=A.get(db.id);
 for(const it of db.fields.power_kwm||[]){ if(!it.ext||!it.ext.includes("yuchai")) continue;
  const old=(da.fields.power_kwm||[]).find(x=>idOf(x)===idOf(it)); if(!old) continue; // only old items w added id
  if((old.ids||[]).includes("yuchai"))continue;
  tot++;const key=norm(db.key);let found=[];
  const cn=JSON.parse(fs.readFileSync("wB/suppliers/cn/yuchai.json","utf8"));
  cn.specTables.forEach((t,ti)=>{if(!t)return;let H=(t.header||[]).map(cells);if(H.length>1)H=H.map(r=>r.length===H[0].length-1?["",...r]:r);
   const hc=H.length?H[0].map((_,j)=>H.map(r=>r[j]||"").join(" ")):[];
   hc.forEach((c,j)=>{if(j>0&&tokOf(c).includes(key)){ for(const [ri,r] of t.rows.entries()){const rc=cells(r);if(rc.length!==hc.length)continue;const lab=rc[0];
     const m=rc[j].match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+)$/);if(!m)continue;
     const rating=/^PRP/i.test(lab)?"prime":/^ESP/i.test(lab)?"standby":null;
     if(rating===it.cond.rating&&Number(m[1])===it.value.kwm&&Number(m[2])===it.cond.rpm&&/\(kW\/rpm\)/i.test(lab))found.push([t.n,ti,ri,rc[j]]);}}});});
  if(found.length)okc++;else bad.push([db.key,st(it.value),st(it.cond),it.unit]);
 }}
console.log("yuchai added to old items",tot,"verified",okc,"bad",bad.length,st(bad.slice(0,10)));
