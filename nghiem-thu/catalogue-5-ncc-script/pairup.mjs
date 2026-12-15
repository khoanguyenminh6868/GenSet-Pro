// node pairup.mjs <top30.tsv> <id> — per turn, pair each "-" row of the supplier with a "+" row of the same supplier + same engine key +
// same set model (first model-looking token of the row text); print counts and every row left unpaired.
import fs from "node:fs";
const [, , f, id] = process.argv;
const rows = fs.readFileSync(f, "utf8").trim().split("\n").map((l) => l.split("\t"));
const byTurn = {};
for (const r of rows) (byTurn[r[0]] ||= []).push(r);
const modelOf = (t) => { const c = t.split("||").slice(1).join("||").split("|").map((x) => x.trim()).filter(Boolean); return c[0] || ""; };
let pairs = 0;
const left = [];
for (const [k, rs] of Object.entries(byTurn)) {
  const outs = rs.filter((r) => r[1] === "-" && r[3].startsWith(id + "|")), ins = rs.filter((r) => r[1] === "+" && r[3].startsWith(id + "|"));
  const used = new Set();
  for (const o of outs) {
    const [, ek] = o[3].split("|"), m = modelOf(o[3]).replace(/[^A-Z0-9]/gi, "").toUpperCase();
    const j = ins.findIndex((x, i) => !used.has(i) && x[3].split("|")[1] === ek && modelOf(x[3]).replace(/[^A-Z0-9]/gi, "").toUpperCase() === m);
    if (j >= 0) { used.add(j); pairs++; } else left.push(o);
  }
  ins.forEach((x, i) => { if (!used.has(i)) left.push(x); });
  for (const r of rs.filter((r) => !r[3].startsWith(id + "|"))) left.push(r);
}
console.log(`cặp cùng máy (dòng cũ ra ↔ dòng mới vào, cùng động cơ + model): ${pairs}; còn lại ${left.length}`);
for (const r of left) console.log(r.join("\t").slice(0, 230));
