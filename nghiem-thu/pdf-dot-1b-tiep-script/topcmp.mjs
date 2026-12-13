// node topcmp.mjs <base.json> <branch.json> <worktree> <id> [--tsv out] — so top 30 Gợi ý gốc ↔ nhánh; xếp nguyên nhân MỌI dòng đổi.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , A, B, wt, id] = process.argv;
const tsvAt = process.argv.indexOf("--tsv");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const sheetN = new Set(S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: /.test(t.title)).map((t) => t.n));
const recs = C.fromSupplier(S).filter((o) => sheetN.has(+o.n));
const engK = new Set(recs.filter((o) => o.kind === "engine").map((o) => C.keyOf(o.model)));
const altK = new Set(recs.filter((o) => o.kind === "alternator").map((o) => C.keyOf(o.model)));
const sheetLines = new Set(recs.map((o) => String(o.line).trim()));
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const cnt = { turns: 0, changed: 0, newSheet: 0, eng: 0, alt: 0, both: 0, own: 0, reorder: 0, other: 0 }, rows = [];
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.turns++;
  const x = (a[k] && a[k].top) || [], y = (b[k] && b[k].top) || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.changed++;
  const xs = new Set(x), ys = new Set(y);
  const turn = [];
  for (const e of [...y.filter((v) => !xs.has(v)).map((v) => ["+", v]), ...x.filter((v) => !ys.has(v)).map((v) => ["-", v])]) {
    const [sup, ek, ak] = e[1].split("|"), line = e[1].split("||").slice(1).join("||");
    let why;
    if (sup === id && e[0] === "+" && [...sheetLines].some((l) => line && C.keyOf(l) === C.keyOf(line.replace(/\|/g, " ")))) why = "dòng mới của tờ";
    else if (engK.has(ek) && altK.has(ak)) why = "động cơ + đầu phát có tờ";
    else if (engK.has(ek)) why = "động cơ có tờ";
    else if (altK.has(ak)) why = "đầu phát có tờ";
    else if (sup === id) why = "dòng của NCC";
    else why = "KHÁC";
    turn.push([k, e[0], why, e[1].slice(0, 160)]);
  }
  // In a turn where a line with the sheet's facts entered / left or moved, a line of no sheet crossing the 30th place is pushed
  // out / pulled in by that move (its own score is the same).
  const explained = turn.some((t) => t[2] !== "KHÁC") || (x.length && y.length && JSON.stringify([...x].sort()) !== JSON.stringify(x) );
  const moved = x.some((v, i) => { const [s, ek, ak] = v.split("|"); return (s === id || engK.has(ek) || altK.has(ak)) && y.indexOf(v) !== i; });
  for (const t of turn) {
    if (t[2] === "KHÁC" && (turn.some((u) => u[2] !== "KHÁC") || moved)) t[2] = "ranh top 30 (dòng có tờ vào / ra / đổi chỗ)";
    const c = { "dòng mới của tờ": "newSheet", "động cơ + đầu phát có tờ": "both", "động cơ có tờ": "eng", "đầu phát có tờ": "alt", "dòng của NCC": "own", KHÁC: "other" }[t[2]] || "edge";
    cnt[c] = (cnt[c] || 0) + 1;
    rows.push(t.join("\t"));
  }
  void explained;
  if (x.length === y.length && [...x].sort().join() === [...y].sort().join()) cnt.reorder++;
}
console.log(JSON.stringify(cnt));
for (const r of rows.filter((r) => r.includes("\tKHÁC\t")).slice(0, 15)) console.log("  ", r);
if (tsvAt > 0) fs.writeFileSync(process.argv[tsvAt + 1], rows.join("\n") + "\n");
