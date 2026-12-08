// node cmp.mjs <dumpX> <dumpY>: mọi lá đổi + đổi hạng / điểm.
import fs from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
let leaves = 0, ch = 0, rk = 0;
b.forEach((y, i) => {
  const x = a[i];
  if (x.id !== y.id || x.size !== y.size) throw new Error("lệch lượt");
  for (const k of new Set([...Object.keys(x.leaves), ...Object.keys(y.leaves)])) {
    leaves++;
    const p = x.leaves[k], q = y.leaves[k];
    if (p && q && p.status === q.status && p.quote === q.quote && p.offered === q.offered && p.note === q.note) continue;
    ch++;
    console.log([y.id, y.size, k, p ? p.status : "(không)", q ? q.status : "(mất)", (q || p).offered.slice(0, 120), "| trích:", (q ? q.quote : "").slice(0, 160), "| ghi chú:", (q ? q.note : "").slice(0, 120), "| cũ:", (p ? p.quote : "").slice(0, 100)].join("\t"));
  }
  if (JSON.stringify(x.configs) !== JSON.stringify(y.configs) || JSON.stringify(x.scores) !== JSON.stringify(y.scores)) { rk++; console.log("HẠNG/ĐIỂM", y.id, y.size, JSON.stringify(x.configs.map((c, j) => c + "=" + x.scores[j])), "→", JSON.stringify(y.configs.map((c, j) => c + "=" + y.scores[j]))); }
});
console.log(`lượt ${b.length}, lá ${leaves}, lá đổi ${ch}, lượt đổi hạng/điểm ${rk}`);
