import fs from "node:fs";
const A = JSON.parse(fs.readFileSync(process.argv[2] + "/std-base.json")), B = JSON.parse(fs.readFileSync(process.argv[2] + "/std-pr.json"));
let same = 0, diff = [], onlyA = [], onlyB = [];
for (const id of Object.keys(A)) { if (!(id in B)) onlyA.push(id); else if (typeof A[id] === "string") { A[id] === B[id] ? same++ : diff.push(id); } }
for (const id of Object.keys(B)) if (!(id in A)) onlyB.push(id);
console.log("doc:", Object.keys(A).length, "->", Object.keys(B).length, " không phải tổ máy, y hệt:", same, " khác:", diff.length, diff.slice(0, 5), " chỉ gốc:", onlyA.length, " chỉ nhánh:", onlyB.length);
let ma = 0, mb = 0, sameM = 0, onlyAk = 0, onlyBk = 0, chg = 0, docsChanged = 0;
const ga = Object.entries(A).filter(([, v]) => typeof v === "object"), gb = new Map(Object.entries(B).filter(([, v]) => typeof v === "object"));
const hs = (m) => new Map(Object.entries(m)); 
const bodyIndexOf = (docs) => docs;
for (const [id, d] of ga) { const e = gb.get(id); if (!e) continue; ma += Object.keys(d.models).length; mb += Object.keys(e.models).length; let dd = false; const inB = new Map(Object.entries(e.models)); const hashB = new Map(); for (const [k, h] of Object.entries(e.models)) hashB.set(h, (hashB.get(h) || 0) + 1);
  for (const [k, h] of Object.entries(d.models)) { if (e.models[k] === h) sameM++; else if (!(k in e.models)) { onlyAk++; dd = true; } else { chg++; dd = true; } }
  for (const k of Object.keys(e.models)) if (!(k in d.models)) onlyBk++;
  if (dd) docsChanged++; }
console.log("genset docs:", ga.length, "model gốc", ma, "nhánh", mb, " cùng khoá + cùng băm:", sameM, " cùng khoá khác băm:", chg, " khoá chỉ ở gốc:", onlyAk, " khoá chỉ ở nhánh:", onlyBk, " doc có đổi:", docsChanged);
