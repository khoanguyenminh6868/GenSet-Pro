import fs from "node:fs";
const KEEP = ["value","unit","cond","missing","suppliers","origin","ids","maker"];
for (const n of ["main","ma","mb"]) { const s = JSON.parse(fs.readFileSync(`snap-${n}.json`,"utf8"));
  const docs = s.docs.map(d => ({ key: d.key, makers: d.makers, makerKeys: d.makerKeys, unread: d.unread, hash: d.hash, fields: Object.fromEntries(Object.entries(d.fields).map(([f,items]) => [f, Array.isArray(items) ? items.map(it => it && typeof it==="object" && !Array.isArray(it) ? Object.fromEntries(KEEP.filter(k=>it[k]!==undefined).map(k=>[k,it[k]])) : it) : items])) }));
  fs.writeFileSync(`slim-${n}.json`, JSON.stringify({ docs })); console.log(n, docs.length); }
