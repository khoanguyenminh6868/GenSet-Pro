import fs from "node:fs";
const rows=fs.readFileSync("out/nl-bang-ban-ghi.tsv","utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); const R=rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]])));
for(const o of ["O1","O2","O4"]){ const m={}; for(const r of R) if(r[o]==="1") m[`${r.ncc}|${r.n}|${r.ti}`]=1; fs.writeFileSync(`out/fueltab-${o}.json`,JSON.stringify(m)); console.log(o,Object.keys(m).length); }
