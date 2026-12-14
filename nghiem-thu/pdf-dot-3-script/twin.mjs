// node twin.mjs <wt> <n from> <n to> — tờ leesLS mới (n trong dải) mà cùng tổ máy còn tờ leesLS khác (mã động cơ khác)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, a, b] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/lees-power.json"), "utf8"));
const ls = S.specTables.filter((t) => /^Datasheet: LS/.test(t.title));
const rec = new Map(C.fromSupplier(S).filter((o) => o.kind === "engine").map((o) => [+o.n, o]));
for (const t of ls.filter((t) => t.n >= +a && t.n <= +b || t.n === 1157)) {
  const others = ls.filter((x) => x !== t && x.title === t.title);
  if (others.length) console.log(`${t.title.slice(11)}\tn${t.n} ${rec.get(t.n)?.model}\t${others.map((x) => `n${x.n} ${rec.get(x.n)?.model}`).join(", ")}`);
}
