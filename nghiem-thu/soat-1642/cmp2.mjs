import fs from "node:fs";
const A = JSON.parse(fs.readFileSync("main.json", "utf8")), B = JSON.parse(fs.readFileSync("pr2.json", "utf8"));
const key = (c) => [c.engine, c.alt, c.ctl, c.genset].join("|");
let diffs = 0;
for (const id of Object.keys(A)) for (let i = 0; i < A[id].runs.length; i++) {
  const a = A[id].runs[i], b = B[id].runs[i];
  const ma = new Map(a.post.map((c) => [key(c), c])), mb = new Map(b.post.map((c) => [key(c), c]));
  const notes = [];
  for (const [k, c] of ma) { const d = mb.get(k); if (!d) continue; const sa = JSON.stringify([c.stat, c.sup, c.notMet, c.optNotMet, c.kind]), sb = JSON.stringify([d.stat, d.sup, d.notMet, d.optNotMet, d.kind]); if (sa !== sb) notes.push(`đổi ${c.name}: ${sa} → ${sb}`); }
  const rankA = a.post.filter((c) => mb.has(key(c))).map(key).join(";"), rankB = b.post.filter((c) => ma.has(key(c))).map(key).join(";");
  if (rankA !== rankB) notes.push("thứ tự các cấu hình chung đổi");
  if (a.message !== b.message) notes.push(`message: "${a.message.slice(0, 120)}" → "${b.message.slice(0, 120)}"`);
  if (JSON.stringify(a.notes) !== JSON.stringify(b.notes)) notes.push(`notes: ${JSON.stringify(a.notes).slice(0, 200)} → ${JSON.stringify(b.notes).slice(0, 200)}`);
  if (JSON.stringify(a.dropped.map((d) => d.dkey || d.name)) !== JSON.stringify(b.dropped.map((d) => d.dkey || d.name))) notes.push(`dropped: ${a.dropped.length} → ${b.dropped.length}`);
  if (notes.length) { diffs++; console.log(id, a.label, "\n  " + notes.join("\n  ")); }
}
console.log("lượt có khác biệt:", diffs);
// per-run counts
const rows = [];
for (const id of Object.keys(A)) for (let i = 0; i < A[id].runs.length; i++) rows.push([id, A[id].runs[i].label, A[id].runs[i].stored.length, A[id].runs[i].pre.length, A[id].runs[i].post.length, B[id].runs[i].post.length, A[id].runs[i].dropped.length, B[id].runs[i].dropped.length].join("\t"));
fs.writeFileSync("perrun.tsv", "id\tlabel\tluu\tpre\tmain_giu\tpr_giu\tmain_bo\tpr_bo\n" + rows.join("\n"));
console.log(rows.join("\n"));
