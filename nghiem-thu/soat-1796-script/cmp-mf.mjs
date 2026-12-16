import fs from "node:fs";
const S = "/tmp/claude-0/s/672950095270/scratchpad/";
const J = (f) => JSON.parse(fs.readFileSync(S + f, "utf8"));
const a = J("mb-mf.json"), b = J("head-mf.json");
const id = (x) => JSON.stringify([x.k, x.key, x.value, x.rpm, x.rating, x.kW, x.sid, x.n, x.line, x.unit, x.sheet]);
const out = [];
let tot = { added: 0, lost: 0 };
for (const mode of ["plain", "std"]) {
  const A = new Set(a[mode].map(id)), B = new Set(b[mode].map(id));
  const add = b[mode].filter((x) => !A.has(id(x))), lost = a[mode].filter((x) => !B.has(id(x)));
  console.log(mode, "base", a[mode].length, "head", b[mode].length, "added", add.length, "lost", lost.length);
  for (const x of add) out.push(["ADD", mode, x.k, x.key, x.value, x.rpm, x.rating, x.sid, x.n, x.line].join("\t"));
  for (const x of lost) out.push(["LOST", mode, x.k, x.key, x.value, x.rpm, x.rating, x.sid, x.n, x.line].join("\t"));
}
fs.writeFileSync(S + "mf-diff.tsv", out.join("\n") + "\n");
