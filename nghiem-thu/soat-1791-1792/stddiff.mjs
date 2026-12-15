import fs from "node:fs";
const [A, B] = process.argv.slice(2);
const fa = fs.readdirSync(A).sort(), fb = new Set(fs.readdirSync(B));
let same = 0, changed = [], onlyA = [], onlyB = [];
const leaves = (o, p = "", out = {}) => { if (o && typeof o === "object") for (const k of Object.keys(o)) leaves(o[k], p + "/" + k, out); else out[p] = o; return out; };
let lost = 0, added = 0, mod = 0; const samples = [];
for (const f of fa) {
  if (!fb.has(f)) { onlyA.push(f); continue; }
  const x = fs.readFileSync(A + "/" + f, "utf8"), y = fs.readFileSync(B + "/" + f, "utf8");
  fb.delete(f);
  if (x === y) { same++; continue; }
  changed.push(f);
  const lx = leaves(JSON.parse(x)), ly = leaves(JSON.parse(y));
  for (const k in lx) if (!(k in ly)) { lost++; if (samples.length < 10) samples.push(["LOST", f, k, lx[k]]); } else if (lx[k] !== ly[k]) { mod++; if (samples.length < 10) samples.push(["MOD", f, k, lx[k], ly[k]]); }
  for (const k in ly) if (!(k in lx)) added++;
}
console.log({ same, changed: changed.length, onlyA: onlyA.length, onlyB: fb.size, leavesLost: lost, leavesMod: mod, leavesAdded: added });
console.log(changed.slice(0, 20)); console.log(JSON.stringify(samples, null, 0).slice(0, 1500));
