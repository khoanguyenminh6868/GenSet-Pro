// (4) Bộ đọc tờ mới (longgenLG / uleenGF / meccaTD) có nhận tờ của NCC khác không? Đưa chữ MỌI bảng tờ (n 1001+) của MỌI NCC qua sheetPick của ba NCC mới.
import { loadSide } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
const B = loadSide("/tmp/claude-0/s/571872746876/scratchpad/wt-pr");
const C = B.C;
const stat = {};
let tables = 0;
for (const s of B.S) for (const t of s.specTables || []) {
  if (!(t.n >= 1001 && t.n < 2000) && !(t.n >= 20001 && t.n < 30000)) continue;
  tables++;
  const lines = [...(t.header || []), ...t.rows];
  for (const id of ["long-gen", "uleengen", "mecca-power"]) {
    let r = null; try { r = C.sheetPick(id, lines); } catch (e) { r = { err: e.message }; }
    if (r) { const k = `${id} đọc tờ của ${s.id}`; stat[k] = (stat[k] || 0) + 1; }
  }
}
console.log("bảng tờ của mọi NCC:", tables); console.log(stat);
// cùng ba NCC: số tờ khớp / tổng
