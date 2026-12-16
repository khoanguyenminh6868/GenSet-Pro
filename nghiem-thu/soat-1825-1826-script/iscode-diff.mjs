import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const R="/tmp/claude-0/s/619933844032/scratchpad";
await import(pathToFileURL(R+"/main/web/conversions.js").href);
await import(pathToFileURL(R+"/main/web/catalog-instr.js").href+"?a");
const A=globalThis.__isCode_A;
await import(pathToFileURL(R+"/p26/web/catalog-instr.js").href+"?b");
const B=globalThis.__isCode_B;
console.log("fn", typeof A, typeof B, A===B);
// universe: every cell / token of every file in cn/ and sources/ (both trees: union), by three splits
const cand=new Map(); // string -> Set(files)
function scan(file, txt){
  const parts=new Set();
  for(const seg of txt.split(/\\n|\n|\\t|\t|"/)){
    for(const c of seg.split("|")) parts.add(c.trim());
    for(const t of seg.split(/\s+/)) parts.add(t);
    for(const t of seg.split(/[\s:–—|,/()]+/)) parts.add(t);
    for(const t of seg.split(/[\s|,;]+/)) parts.add(t);
  }
  for(const s of parts){ if(s && s.length<=40 && /\d\s?cc$/i.test(s)){ if(!cand.has(s)) cand.set(s,new Set()); cand.get(s).add(file);} }
}
for(const t of ["main","p25","p26"]){
  const cn=R+"/"+t+"/suppliers/cn"; for(const f of fs.readdirSync(cn)) if(f.endsWith(".json")) scan(f.replace(".json",""), fs.readFileSync(cn+"/"+f,"utf8"));
  const so=R+"/"+t+"/suppliers/sources"; for(const d of fs.readdirSync(so)){ const dd=so+"/"+d; if(!fs.statSync(dd).isDirectory()) continue; for(const f of fs.readdirSync(dd)) if(f.endsWith(".md")) scan(d+"/"+f, fs.readFileSync(dd+"/"+f,"utf8")); }
}
// seen strings by isCode during fromSupplier of every NCC (both trees) are added below if provided
const seen=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],"utf8")):[];
for(const s of seen) if(/\d\s?cc$/i.test(s)){ if(!cand.has(s)) cand.set(s,new Set()); cand.get(s).add("(isCode-seen)"); }
const rows=[]; let same=0;
for(const [s,fs_] of [...cand].sort()){
  for(const opt of [undefined,{ctl:true}]){
    const a=A(s,opt), b=B(s,opt);
    if(a!==b) rows.push([s,opt?"ctl":"",a,b,[...fs_].slice(0,6).join(",")+(fs_.size>6?" …+"+(fs_.size-6):"")]); else same++;
  }
}
console.log("candidates /\\d\\s?cc$/i:",cand.size,"cùng kết quả:",same,"ĐỔI:",rows.length);
for(const r of rows) console.log(r.join("\t"));
