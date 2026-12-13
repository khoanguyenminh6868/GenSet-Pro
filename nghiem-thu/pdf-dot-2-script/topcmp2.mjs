// node topcmp2.mjs <base.json> <branch.json> <worktree> [--tsv out] — so top 30 gốc ↔ nhánh; xếp nguyên nhân MỌI dòng đổi theo bản ghi
// mới của PDF đợt 2 (penlucky n5001, tờ 1001+ của long-gen / uleengen / mecca-power).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , A, B, wt] = process.argv;
const tsvAt = process.argv.indexOf("--tsv");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const IDS = ["penlucky", "long-gen", "uleengen", "mecca-power"];
const recs = [];
for (const id of IDS) {
  const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
  for (const o of C.fromSupplier(S)) if ((id === "penlucky" && o.n === 5001) || (id !== "penlucky" && C.isSheetNo(+o.n))) recs.push(o);
}
const engK = new Set(recs.filter((o) => o.kind === "engine").map((o) => C.keyOf(o.model)));
const altK = new Set(recs.filter((o) => o.kind === "alternator").map((o) => C.keyOf(o.model)));
const newLines = new Set(recs.map((o) => `${o.supplierId}|${C.keyOf(String(o.line))}`));
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const cnt = { turns: 0, changed: 0, reorderOnly: 0 }, rows = [];
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.turns++;
  const x = (a[k] && a[k].top) || [], y = (b[k] && b[k].top) || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.changed++;
  if (x.length === y.length && [...x].sort().join() === [...y].sort().join()) { cnt.reorderOnly++; }
  const xs = new Set(x), ys = new Set(y), turn = [];
  for (const e of [...y.filter((v) => !xs.has(v)).map((v) => ["+", v]), ...x.filter((v) => !ys.has(v)).map((v) => ["-", v])]) {
    const [sup, ek, ak] = e[1].split("|"), line = e[1].split("||").slice(1).join("||");
    let why;
    if (IDS.includes(sup) && e[0] === "+" && newLines.has(`${sup}|${C.keyOf(line.replace(/\|/g, " "))}`)) why = "dòng mới (catalog / tờ)";
    else if (engK.has(ek) && altK.has(ak)) why = "động cơ + đầu phát có bản ghi mới";
    else if (engK.has(ek)) why = "động cơ có bản ghi mới";
    else if (altK.has(ak)) why = "đầu phát có bản ghi mới";
    else if (IDS.includes(sup)) why = "dòng của NCC đợt 2";
    else why = "KHÁC";
    turn.push([k, e[0], why, e[1].slice(0, 200)]);
  }
  const moved = x.some((v, i) => { const [s, ek, ak] = v.split("|"); return (IDS.includes(s) || engK.has(ek) || altK.has(ak)) && y.indexOf(v) !== i; });
  for (const t of turn) {
    if (t[2] === "KHÁC" && (turn.some((u) => u[2] !== "KHÁC") || moved)) t[2] = "ranh top 30 (lượt có dòng mới / có bản ghi mới vào, ra, đổi chỗ)";
    const c = `${t[2]} ${t[1] === "+" ? "vào" : "ra"}`;
    cnt[c] = (cnt[c] || 0) + 1;
    rows.push(t.join("\t"));
  }
}
console.log(JSON.stringify(cnt, null, 1));
for (const r of rows.filter((r) => r.includes("\tKHÁC\t")).slice(0, 15)) console.log("  ", r);
if (tsvAt > 0) fs.writeFileSync(process.argv[tsvAt + 1], rows.join("\n") + "\n");
