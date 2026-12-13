import fs from "node:fs";
const A = JSON.parse(fs.readFileSync("main.json", "utf8")), B = JSON.parse(fs.readFileSync("pr2.json", "utf8"));
const key = (c) => [c.engine, c.alt, c.ctl, c.genset].join("|");
let nA = 0, nB = 0, stored = 0; const added = [], removed = [], tw = [];
for (const id of Object.keys(A)) for (let i = 0; i < A[id].runs.length; i++) {
  const a = A[id].runs[i], b = B[id].runs[i]; stored += a.stored.length;
  const ka = new Map(a.post.map((c) => [key(c), c])), kb = new Map(b.post.map((c) => [key(c), c]));
  nA += ka.size; nB += kb.size;
  for (const [k, c] of kb) if (!ka.has(k)) added.push({ id, label: a.label, c });
  for (const [k, c] of ka) if (!kb.has(k)) removed.push({ id, label: a.label, c });
  if (a.twice && !(a.twice.same && b.twice?.same)) tw.push([id, a.twice, b.twice]);
  if (b.twice && !(b.twice.same && b.twice.droppedSame && b.twice.msgSame)) tw.push([id, "pr", b.twice]);
}
console.log({ stored, main: nA, pr: nB, added: added.length, removed: removed.length, twiceProblems: tw.length });
for (const x of added) console.log("ADD", x.id, x.label, "|", x.c.name, "|", x.c.alt, "|", x.c.ctl, x.c.kind);
for (const x of removed) console.log("REM", x.id, x.label, "|", x.c.name);
fs.writeFileSync("added.json", JSON.stringify(added));
