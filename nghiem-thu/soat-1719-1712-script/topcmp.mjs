// Tự viết: so top 30 hai lượt đo (part.jsonl hoặc .json) theo từng lượt: y nguyên / đổi thứ tự / đổi tập / đổi điểm / chỉ đổi chữ khoá.
import fs from "node:fs";
const [,, a, b, out] = process.argv;
const load = (f) => { const j = JSON.parse(fs.readFileSync(f, "utf8")); return new Map(Object.entries(j)); };
const A = load(a), B = load(b);
console.log("lượt", A.size, B.size);
const sup = (r) => r.split("|")[0];
// khoá "gốc" của dòng: bỏ chữ sau nhóm 4 đầu (NCC|động cơ|đầu phát||) -> so tập theo (NCC, động cơ, đầu phát, ô tổ máy đầu tiên)
const rows = [];
const cnt = { same: 0, order: 0, scoreOnly: 0, setChange: 0, keyOnly: 0, error: 0 };
for (const [id, x] of A) {
  const y = B.get(id); if (!y) { cnt.error++; continue; }
  const xt = x.top, yt = y.top, xs = x.topScore, ys = y.topScore;
  if (JSON.stringify(xt) === JSON.stringify(yt) && JSON.stringify(xs) === JSON.stringify(ys)) { cnt.same++; continue; }
  const hd = (r) => r.split("|").slice(0, 5).join("|"); // NCC|động cơ|đầu phát||tên tổ máy
  const xh = xt.map(hd), yh = yt.map(hd);
  const sameHead = JSON.stringify(xh) === JSON.stringify(yh);
  const sameScore = JSON.stringify(xs) === JSON.stringify(ys);
  let kind;
  if (sameHead && sameScore) { kind = "keyOnly"; cnt.keyOnly++; }
  else if (sameHead) { kind = "scoreOnly"; cnt.scoreOnly++; }
  else if (JSON.stringify([...xh].sort()) === JSON.stringify([...yh].sort())) { kind = "order"; cnt.order++; }
  else { kind = "setChange"; cnt.setChange++; }
  const inn = yh.filter((h) => !xh.includes(h)), outt = xh.filter((h) => !yh.includes(h));
  rows.push([id, kind, inn.join(" ## "), outt.join(" ## "), "droppedΔ=" + (y.dropped - x.dropped), "allΔ=" + (y.all.length - x.all.length)].join("\t"));
}
console.log(cnt);
fs.writeFileSync(out, rows.join("\n") + "\n");
