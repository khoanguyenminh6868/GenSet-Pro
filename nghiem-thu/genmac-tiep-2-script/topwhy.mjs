// node topwhy.mjs <top30.tsv>: mỗi lượt đổi — số A vào, số ra (B/C); dòng ra cùng động cơ với dòng A vào cùng lượt? in lượt / dòng không khớp
import fs from "node:fs";
const rows = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => l.split("\t"));
const by = new Map();
for (const r of rows) (by.get(r[0]) || by.set(r[0], []).get(r[0])).push(r);
let ok = 0, bad = 0, pairs = 0;
const eng = (v) => v.split("|")[1];
for (const [k, rs] of by) {
  const inA = rs.filter((r) => r[1] === "+"), out = rs.filter((r) => r[1] === "-");
  const ea = inA.map((r) => eng(r[3])), eo = out.map((r) => eng(r[3]));
  const same = [...ea].sort().join() === [...eo].sort().join();
  if (same && inA.every((r) => r[2].startsWith("A"))) { ok++; pairs += inA.length; } else { bad++; console.log(`LỆCH\t${k}\tvào ${inA.map((r) => r[2][0] + ":" + r[3].slice(0, 70)).join(" ; ")}\tra ${out.map((r) => r[2][0] + ":" + r[3].slice(0, 70)).join(" ; ")}`); }
}
console.log(`lượt khớp 1-1 cùng động cơ: ${ok} (${pairs} cặp), lệch: ${bad}`);
