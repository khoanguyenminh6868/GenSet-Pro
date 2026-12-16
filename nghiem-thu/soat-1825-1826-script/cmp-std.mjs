import fs from "node:fs"; import path from "node:path";
const [a,b,outf]=process.argv.slice(2);
const strip=(o)=>{ if(Array.isArray(o)) return o.map(strip); if(o&&typeof o==="object"){const r={};for(const k of Object.keys(o).sort()){ if(["table","row","hash","n","line"].includes(k)) continue; r[k]=strip(o[k]);} return r;} return o; };
const key=f=>f.replace(/-[0-9a-f]{8}\.json$/,"");
const idx=d=>{const m=new Map();for(const f of fs.readdirSync(d)){m.set(JSON.parse(fs.readFileSync(path.join(d,f),"utf8")).id||key(f),path.join(d,f))}return m};
const A=idx(a),B=idx(b);let onlyA=[],onlyB=[],bytes=0,changed=[];
for(const [id,pa] of A){const pb=B.get(id);if(!pb){onlyA.push(id);continue} const ta=fs.readFileSync(pa,"utf8"),tb=fs.readFileSync(pb,"utf8"); if(ta===tb)continue; bytes++; const ja=JSON.stringify(strip(JSON.parse(ta))),jb=JSON.stringify(strip(JSON.parse(tb))); if(ja!==jb)changed.push([id,JSON.parse(ta),JSON.parse(tb)])}
for(const id of B.keys()) if(!A.has(id)) onlyB.push(id);
console.log("doc gốc",A.size,"doc nhánh",B.size,"khác byte",bytes,"đổi giá trị (bỏ table/row/hash/n/line)",changed.length,"mất doc",onlyA.length,"thêm doc",onlyB.length);
console.log("MẤT DOC:",onlyA.join(", "));console.log("THÊM DOC:",onlyB.join(", "));
// chi tiết giá trị mất / thêm
const lines=[];
const vals=(d)=>{const out=new Set();const walk=(o,p)=>{if(Array.isArray(o))o.forEach(x=>walk(x,p));else if(o&&typeof o==="object"){ if("value" in o&&Object.keys(o).some(k=>k==="suppliers"||k==="raw"||k==="n"||k==="sources")){out.add(p+"="+JSON.stringify(o.value))} for(const k of Object.keys(o)){ if(["table","row","hash","n","line","suppliers","raw"].includes(k))continue; walk(o[k],p?p+"."+k:k)}} };walk(d.fields||{},"");return out};
let lost=0,added=0;
for(const [id,x,y] of changed){const va=vals(x),vb=vals(y);const ls=[...va].filter(v=>!vb.has(v)),ad=[...vb].filter(v=>!va.has(v));lost+=ls.length;added+=ad.length;lines.push(id+"\t-"+ls.length+"\t+"+ad.length+"\t"+ls.slice(0,6).join(" ; ").slice(0,300)+"\t"+ad.slice(0,6).join(" ; ").slice(0,300))}
console.log("giá trị field mất:",lost,"thêm:",added);fs.writeFileSync(outf,lines.join("\n"));
