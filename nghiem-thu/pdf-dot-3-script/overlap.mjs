// node overlap.mjs <wt> <id> <title re of the new format> — tổ máy vừa có bản ghi từ bảng tờ MỚI vừa có bản ghi từ bảng khác
// (bảng tờ cũ n1001+ hay bảng web), cùng động cơ; in số + công suất hai bên.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, re] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const R = new RegExp(re);
const newN = new Set(s.specTables.filter((t) => C.isSheetNo(+t.n) && R.test(t.title)).map((t) => t.n));
const recs = C.fromSupplier(s).filter((o) => o.kind === "engine");
const k = (o) => `${o.genset}|${C.keyOf(o.model)}`;
const nw = new Map(), old = new Map();
for (const o of recs) (newN.has(+o.n) ? nw : old).set(k(o), [...((newN.has(+o.n) ? nw : old).get(k(o)) || []), o]);
let both = 0, sheetOld = 0, diff = 0;
const pw = (o) => JSON.stringify(o.power || {}) + (o.freq ? "@" + o.freq : "");
for (const [key, a] of nw) {
  const b = old.get(key);
  if (!b) continue;
  both++;
  const isOldSheet = b.some((o) => C.isSheetNo(+o.n));
  if (isOldSheet) sheetOld++;
  const d = b.some((o) => pw(o) !== pw(a[0]));
  if (d) diff++;
  if (process.argv.includes("-v")) console.log(`${key}\tmới n${a.map((o) => o.n).join(",")} ${pw(a[0])}\tcũ ${b.map((o) => "n" + o.n + " " + pw(o)).join(" ; ")}`);
}
console.log(`${id}: tổ máy+động cơ của tờ mới ${nw.size}; cũng có bản ghi khác ${both} (bảng tờ cũ n1001+: ${sheetOld}); công suất/tần số khác ${diff}`);
