// node notes.mjs <wt> <id> — ghi chú bộ đọc (C.unread) của các bảng tờ của một NCC, dạng TSV: ncc, loai, n, to_may, "", chi tiết
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const title = new Map(S.specTables.map((t) => [t.n, t.title]));
for (const x of C.unread([S])) {
  if (!C.isSheetNo(+x.n) || !/^Datasheet: /.test(title.get(+x.n) || "")) continue;
  if (!/^tờ/.test(x.reason)) continue;
  console.log([id, `bỏ số: ${x.reason.replace(/^tờ trong danh sách SHEET_FORMATS: |^tờ: /, "")}`, x.n, String(title.get(+x.n)).replace(/^Datasheet: /, ""), "", String(x.detail ?? "").replace(/\s+/g, " ")].join("\t"));
}
