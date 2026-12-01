// Tổng hợp số liệu cho báo cáo: hiện trạng + cách ghi theo NCC / giá trị / phạm vi.
import fs from "node:fs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const R=rd("out/nl-o.tsv"); const g=(arr,fn)=>{const m=new Map();for(const r of arr){const k=fn(r);m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
const cls=["A","C","D","L","T","O","P","N"];
const name={A:"A nhãn nhiên liệu + giá trị",C:"C cột nhãn nhiên liệu",D:"D kiểu động cơ (Type/Engine/Cycle)",L:"L nhãn/tiêu đề cột",T:"T tên trang/tiêu đề bảng",O:"O ô khác",P:"P văn xuôi",N:"N loại trừ (Gas Feeding Model)"};
for(const c of cls){ const f=R.filter(r=>r.cls[0]===c); const val=g(f,r=>r.kinds||"-"); const ncc=new Set(f.map(r=>r.ncc)); const tabs=new Set(f.map(r=>r.ncc+"|"+r.n+"|"+r.ti));
  console.log(`## ${name[c]}: ${f.length} ô / ${tabs.size} bảng / ${ncc.size} NCC; giá trị:`, val.slice(0,8).map(x=>x[0]+" "+x[1]).join("; ")); }
// A theo nhãn
console.log("A theo nhãn",g(R.filter(r=>r.cls[0]==="A"),r=>r.label).slice(0,15));
// A/C diesel phạm vi
const AC=R.filter(r=>"AC".includes(r.cls[0])); console.log("A+C phạm vi",g(AC,r=>r.scope)); console.log("A+C ncc",g(AC,r=>r.ncc+" "+r.kinds).slice(0,40));
