// tide: giữ hồ sơ của #1789, chỉ thay bảng n5001 / 5002 bằng bảng đọc lại (thêm trang 1–2), câu trích nguồn theo cách #1789 (mọi dòng bảng)
import fs from "node:fs";
const S = "/tmp/claude-0/s/785748801937/scratchpad", F = "/home/user/wt-tide/suppliers/cn/tide-power.json";
const before = JSON.parse(fs.readFileSync(`${S}/tide.before.json`, "utf8")), after = JSON.parse(fs.readFileSync(F, "utf8"));
for (const n of [5001, 5002]) {
  const bs = before.sources.find((s) => s.n === n), oldRows = before.specTables.filter((t) => t.n === n).flatMap((t) => t.rows);
  const extra = bs.quote.filter((q) => !oldRows.includes(q));
  console.log(n, "quote cũ = mọi dòng bảng?", JSON.stringify(bs.quote.filter((q) => oldRows.includes(q))) === JSON.stringify(oldRows), "dòng quote ngoài bảng", extra.length);
  const nt = after.specTables.filter((t) => t.n === n);
  bs.quote = [...nt.flatMap((t) => t.rows), ...extra];
  // bảng: thay tại chỗ (giữ vị trí khối bảng của n trong mảng)
  const at = before.specTables.findIndex((t) => t.n === n);
  before.specTables = before.specTables.filter((t) => t.n !== n);
  before.specTables.splice(at, 0, ...nt);
}
fs.writeFileSync(F, JSON.stringify(before, null, 2) + "\n");
