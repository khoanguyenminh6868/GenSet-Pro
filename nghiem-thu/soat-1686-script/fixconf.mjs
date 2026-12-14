import fs from "node:fs";
const f="suppliers/CLAUDE.md"; const L=fs.readFileSync(f,"utf8").split("\n");
const i=L.findIndex(x=>x.startsWith("<<<<<<<")), m=L.findIndex(x=>x.startsWith("=======")), e=L.findIndex(x=>x.startsWith(">>>>>>>"));
const head=L.slice(i+1,m), theirs=L.slice(m+1,e);
const bLine=theirs.filter(x=>x.includes("PDF đợt 3 phần B"));
L.splice(i,e-i+1,...bLine,...head);
fs.writeFileSync(f,L.join("\n"));
