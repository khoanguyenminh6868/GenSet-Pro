import fs from "node:fs";
const A = JSON.parse(fs.readFileSync("std-base.json")), B = JSON.parse(fs.readFileSync("std-pr.json"));
const add=[],chg=[],del=[];
for (const k in A) if (!(k in B)) del.push(k); else if (A[k]!==B[k]) chg.push([k,A[k],B[k]]);
for (const k in B) if (!(k in A)) add.push([k,B[k]]);
console.log("paths", Object.keys(A).length, Object.keys(B).length, "added", add.length, "changed", chg.length, "deleted", del.length);
const docs = (arr)=>[...new Set(arr.map(x=>(Array.isArray(x)?x[0]:x).split("/")[0]))];
console.log("docs touched add", docs(add).length, "chg", docs(chg).length, "del", docs(del).length);
const pre=(k)=>k.split("/").slice(0,1)[0].split(":").slice(0,2).join(":");
const bySup={}; for(const x of [...add,...chg]) { const k=x[0]; const d=k.split("/")[0]; bySup[d.replace(/:[^:]*$/,"")]=(bySup[d.replace(/:[^:]*$/,"")]||0)+1; }
console.log(Object.entries(bySup).slice(0,20));
const fields={}; for(const x of [...add,...chg]) { const p=x[0].split("/"); const f=p.filter(s=>/airflow|air_flow|cooling|coolAir|cooling_air_flow/i.test(s))[0]||"OTHER:"+p.slice(-3).join("/"); fields[f]=(fields[f]||0)+1; }
console.log(fields);
console.log(JSON.stringify(chg.slice(0,5)).slice(0,1500));
fs.writeFileSync("std-diff.json", JSON.stringify({add,chg,del}));
