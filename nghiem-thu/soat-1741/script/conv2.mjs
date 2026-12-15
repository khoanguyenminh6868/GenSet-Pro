import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const WT="/tmp/claude-0/s/078581483036/scratchpad/wtg2";
for (const f of ["conversions.js","spec-norm.js","loc-dong-co.js"]) await import(pathToFileURL(path.join(WT,"web",f)).href);
const L=globalThis.GenbidLocDongCo;
const src=fs.readFileSync(path.join(WT,"web","conversions.js"),"utf8");
const kHp=+src.match(/kw_from_hp:[^\n]*P_hp \* ([0-9.]+)/)[1], kPs=+src.match(/kw_from_ps:[^\n]*P_PS \* ([0-9.]+)/)[1];
console.log("hệ số đọc từ conversions.js:",kHp,kPs);
const K=JSON.parse(fs.readFileSync("g2-keys.json","utf8")).map(r=>r.k);
const vals=(k)=>(k.pow||[]).map(id=>id.match(/^(kW|HP|PS)\|(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/)).filter(Boolean).map(m=>({u:m[1],a:+m[2],b:m[3]?+m[3]:+m[2]}));
const kw=(u,n)=>u==="kW"?n:u==="HP"?n*kHp:n*kPs;
const hand=(k,lo,hi,fu)=>vals(k).some(x=>{const a=kw(x.u,x.a),b=kw(x.u,x.b),l=lo==null?null:kw(fu,lo),h=hi==null?null:kw(fu,hi);return (l==null||b>=l)&&(h==null||a<=h)});
const F0={comprFrom:"",comprTo:"",comprNone:"",cyl:"",lay:"",emis:"",gov:"",cool:"",start:"",speed:"",asp:""};
let tried=0,bad=0; const ex=[];
const test=(lo,hi,fu)=>{ tried++; const f={...F0,powFrom:lo==null?"":String(lo),powTo:hi==null?"":String(hi),powUnit:fu};
  let a=0,b=0,diff=0; for(const k of K){const x=L.matches(k,f),y=hand(k,lo,hi,fu); if(x!==y)diff++; }
  if(diff){bad++; if(ex.length<10)ex.push([lo,hi,fu,diff]);} };
// lưới ngẫu nhiên + biên đúng số trong dữ liệu (±epsilon)
let seed=12345; const rnd=()=> (seed=(seed*1664525+1013904223)%4294967296)/4294967296;
for(let i=0;i<1500;i++){ const lo=Math.round(rnd()*2000*10)/10, w=Math.round(rnd()*300*10)/10; for(const fu of ["kW","HP"]){ test(lo,lo+w,fu); test(lo,null,fu); test(null,lo,fu);} }
const edges=new Set(); for(const k of K) for(const x of vals(k)) for(const n of [x.a,x.b]) { edges.add(n); }
for(const n of [...edges].slice(0,1500)) for(const fu of ["kW","HP"]) { test(n,n,fu); test(Math.round(n*kHp*1e4)/1e4,Math.round(n*kHp*1e4)/1e4,"kW"); test(Math.round(n/kHp*1e4)/1e4,Math.round(n/kHp*1e4)/1e4,"HP"); }
console.log({tried,bad,ex});
// điểm biên cụ thể của báo cáo
const ex1=(n,hi,fu)=>K.filter(k=>L.matches(k,{...F0,powFrom:String(n),powTo:hi==null?"":String(hi),powUnit:fu})).length;
console.log("134.1 HP là", (134.1*kHp).toFixed(5),"kW; từ 100 kWm:",ex1(100,100,"kW"));
