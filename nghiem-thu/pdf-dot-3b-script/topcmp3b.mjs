// node topcmp3b.mjs <base.json> <branch.json> <wt nhánh> <wt gốc> [--tsv out] — top 30 gốc ↔ nhánh đợt 3B; xếp nguyên nhân MỌI dòng đổi:
// bản ghi koten mới (n4016–4024) hoặc bản ghi koten được thêm ô (so fromSupplier gốc ↔ nhánh), động cơ của chúng, ranh top 30.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , A, B, wt, wtBase] = process.argv;
const tsvAt = process.argv.indexOf("--tsv");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (w) => C.fromSupplier(JSON.parse(fs.readFileSync(path.join(w, "suppliers/cn/koten-power.json"), "utf8")));
const k = (o) => [o.n, o.kind, o.model, o.genset].join("|");
const old = new Map(load(wtBase).map((o) => [k(o), JSON.stringify(o.specs || [])]));
const recs = load(wt).filter((o) => !old.has(k(o)) || old.get(k(o)) !== JSON.stringify(o.specs || []));
const isNew = (o) => !old.has(k(o));
const engK = new Set(recs.filter((o) => o.kind === "engine").map((o) => C.keyOf(o.model)));
const lineOf = new Map(recs.map((o) => [`koten-power|${C.keyOf(String(o.line))}`, isNew(o) ? "dòng mới n4016–4024" : "dòng cũ được thêm ô"]));
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const cnt = { turns: 0, changed: 0, reorderOnly: 0 }, rows = [];
for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.turns++;
  const x = (a[key] && a[key].top) || [], y = (b[key] && b[key].top) || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.changed++;
  if (x.length === y.length && [...x].sort().join() === [...y].sort().join()) cnt.reorderOnly++;
  const xs = new Set(x), ys = new Set(y), turn = [];
  for (const e of [...y.filter((v) => !xs.has(v)).map((v) => ["+", v]), ...x.filter((v) => !ys.has(v)).map((v) => ["-", v])]) {
    const [sup, ek] = e[1].split("|"), line = e[1].split("||").slice(1).join("||");
    let why;
    const lk = `${sup}|${C.keyOf(line.replace(/\|/g, " "))}`;
    if (sup === "koten-power" && lineOf.has(lk)) why = lineOf.get(lk);
    else if (engK.has(ek)) why = "động cơ có bản ghi koten mới / thêm ô";
    else why = "KHÁC";
    turn.push([key, e[0], why, e[1].slice(0, 200)]);
  }
  const moved = x.some((v, i) => { const [s, ek] = v.split("|"); return (s === "koten-power" || engK.has(ek)) && y.indexOf(v) !== i; });
  for (const t of turn) {
    if (t[2] === "KHÁC" && (turn.some((u) => u[2] !== "KHÁC") || moved)) t[2] = "ranh top 30 (lượt có dòng koten / động cơ của nó vào, ra, đổi chỗ)";
    const c = `${t[2]} ${t[1] === "+" ? "vào" : "ra"}`;
    cnt[c] = (cnt[c] || 0) + 1;
    rows.push(t.join("\t"));
  }
}
console.log(JSON.stringify(cnt, null, 1));
for (const r of rows.filter((r) => r.includes("\tKHÁC\t")).slice(0, 20)) console.log("  ", r);
if (tsvAt > 0) fs.writeFileSync(process.argv[tsvAt + 1], rows.join("\n") + "\n");
