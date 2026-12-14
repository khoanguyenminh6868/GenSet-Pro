// node fixture.mjs <wt> <ref> <out> — bảng tờ cũ "Datasheet: PDF" của lees-power có ở ref mà cây hiện tại không còn (bị tờ mới thay)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , wt, ref, out] = process.argv;
const A = JSON.parse(execFileSync("git", ["-C", wt, "show", `${ref}:suppliers/cn/lees-power.json`], { maxBuffer: 1 << 28 }).toString());
const B = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/lees-power.json"), "utf8"));
const left = new Set(B.specTables.map((t) => t.n));
const gone = A.specTables.filter((t) => t.title === "Datasheet: PDF" && !left.has(t.n));
fs.writeFileSync(out, JSON.stringify({ note: `lees-power: bảng tờ cũ "Datasheet: PDF" (crawl-datasheets) bị tờ leesLS cùng tổ máy + động cơ + tần số thay (PDF đợt 3 phần A, a3, Khoa duyệt 14/12/2026); giữ để test bộ đọc bảng dọc`, specTables: gone }, null, 1) + "\n");
console.log(gone.length, "bảng,", new Set(gone.map((t) => t.n)).size, "n");
