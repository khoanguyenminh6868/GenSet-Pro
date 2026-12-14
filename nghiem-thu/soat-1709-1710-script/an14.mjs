import fs from "node:fs";
const L = (n) => JSON.parse(fs.readFileSync(`${n}.json`, "utf8"));
for (const [A,B] of [["snap-main","snap-ma"],["snap-ma","snap-mb"],["snap-main","snap-mb"],["snap-main","snapold-mb"]]) {
  const a=L(A), b=L(B); const diff={}; let eng=0, mk=0, mkk=0, old=0, hasdoc=0;
  for (const k of Object.keys(a.engines)) { const x=a.engines[k], y=b.engines[k];
    for (const g of new Set([...Object.keys(x.groups),...Object.keys(y.groups)])) if (JSON.stringify(x.groups[g])!==JSON.stringify(y.groups[g])) diff[g]=(diff[g]||0)+1;
    if (JSON.stringify(x.makers)!==JSON.stringify(y.makers)) mk++; if (JSON.stringify(x.makerKeys)!==JSON.stringify(y.makerKeys)) mkk++; if (JSON.stringify(x.old)!==JSON.stringify(y.old)) old++; }
  console.log(A,"→",B,"engines đổi theo nhóm:",JSON.stringify(diff),"makers đổi",mk,"makerKeys đổi",mkk,"đường cũ (catalog) đổi",old);
}
