// IDS=genmac node topcmp5.mjs <base.json> <branch.json> <worktree> [--tsv out] — top 30 gốc ↔ nhánh; nguyên nhân MỌI dòng đổi theo bản
// ghi catalogue mới (n ≥ 5001) của NCC trong IDS: dòng mới vào, dòng cũ của chính NCC (bảng Tìm NCC bị thay) ra, động cơ / đầu phát có
// bản ghi mới (dòng NCC khác đổi chỗ), ranh top 30.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , A, B, wt] = process.argv;
const tsvAt = process.argv.indexOf("--tsv");
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const IDS = (process.env.IDS || "genmac").split(",");
const recs = [];
for (const id of IDS) {
  const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
  for (const o of C.fromSupplier(S)) if (+o.n >= 5001) recs.push({ ...o, supplierId: id });
}
const engK = new Set(recs.filter((o) => o.kind === "engine").map((o) => C.keyOf(o.model)));
const newLines = new Set(recs.map((o) => `${o.supplierId}|${C.keyOf(String(o.line))}`));
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const cnt = { turns: 0, changed: 0, reorderOnly: 0 }, rows = [], engs = {}, sups = {};
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.turns++;
  const x = (a[k] && a[k].top) || [], y = (b[k] && b[k].top) || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.changed++;
  if (x.length === y.length && [...x].sort().join() === [...y].sort().join()) cnt.reorderOnly++;
  const xs = new Set(x), ys = new Set(y), turn = [];
  for (const e of [...y.filter((v) => !xs.has(v)).map((v) => ["+", v]), ...x.filter((v) => !ys.has(v)).map((v) => ["-", v])]) {
    const [sup, ek] = e[1].split("|"), line = e[1].split("||").slice(1).join("||");
    let why;
    if (IDS.includes(sup) && e[0] === "+" && newLines.has(`${sup}|${C.keyOf(line.replace(/\|/g, " "))}`)) why = "dòng catalogue mới";
    else if (IDS.includes(sup) && e[0] === "-") why = "dòng cũ của NCC (bảng Tìm NCC thay / dòng NCC đổi)";
    else if (IDS.includes(sup)) why = "dòng của NCC";
    else if (engK.has(ek)) why = "động cơ có bản ghi mới";
    else why = "KHÁC";
    turn.push([k, e[0], why, e[1].slice(0, 220)]);
    if (why !== "KHÁC") { engs[ek] = (engs[ek] || 0) + 1; sups[sup] = (sups[sup] || 0) + 1; }
  }
  const moved = x.some((v, i) => { const [s, ek] = v.split("|"); return (IDS.includes(s) || engK.has(ek)) && y.indexOf(v) !== i; });
  for (const t of turn) {
    if (t[2] === "KHÁC" && (turn.some((u) => u[2] !== "KHÁC") || moved)) t[2] = "ranh top 30 (lượt có dòng mới / bản ghi mới vào, ra, đổi chỗ)";
    const c = `${t[2]} ${t[1] === "+" ? "vào" : "ra"}`;
    cnt[c] = (cnt[c] || 0) + 1;
    rows.push(t.join("\t"));
  }
}
console.log(JSON.stringify(cnt, null, 1));
console.log("động cơ:", Object.entries(engs).sort((p, q) => q[1] - p[1]).slice(0, 8).map((e) => e.join(" ")).join(", "));
console.log("NCC:", Object.entries(sups).sort((p, q) => q[1] - p[1]).slice(0, 8).map((e) => e.join(" ")).join(", "));
for (const r of rows.filter((r) => r.includes("\tKHÁC\t")).slice(0, 20)) console.log("  ", r);
if (tsvAt > 0) fs.writeFileSync(process.argv[tsvAt + 1], rows.join("\n") + "\n");
