// Soát #1372: keepEight — nhánh "thay cấu hình cuối" (24 lượt thật không có ca nào) và lũy đẳng khi chạy lại trên kết quả.
import path from "node:path"; import { pathToFileURL } from "node:url";
const M = await import(pathToFileURL(path.join(path.resolve(process.argv[2]), "suppliers", "config-bot.mjs")).href);
const mkc = (id, mk, nm) => ({ id, engine: { model: `E${id}`, make: mk }, nm });
const pass = (all, overIds) => {
  const xs = all.map((c, j) => ({ c, s: [c.nm, 0, 0, 0, 0, 0, 0], i: j }));
  const posOf = new Map(xs.map((x, j) => [x.c, { x, j }]));
  const list = xs.filter((x) => !overIds.includes(x.c.id)), over = xs.filter((x) => overIds.includes(x.c.id)).map((x) => x.c);
  return M.keepEight(list, over, posOf).map((x) => x.c);
};
// A1..A7 0 không đạt, X (hãng đã đủ trần) 1, A8 2, A9 2.
const A = [0, 0, 0, 0, 0, 0, 0].map((n, k) => mkc(`A${k + 1}`, `m${k}`, n));
const X = mkc("X", "m0", 1), A8 = mkc("A8", "m8", 2), A9 = mkc("A9", "m9", 2);
const r1 = pass([...A, X, A8, A9], ["X"]);
console.log("lượt 1:", r1.map((c) => c.id).join(" "));
const r2 = pass(r1, ["X"]);
console.log("lượt 2 (chạy lại trên kết quả, X vẫn vượt trần):", r2.map((c) => c.id).join(" "));
// Nếu trần cứng khi dưới 8 (bỏ nhánh n < MAX cho cấu hình vượt trần): lượt 2 chỉ còn A1..A7 (X bỏ, A8 đã mất ở lượt 1).
console.log("trần cứng khi dưới 8 → lượt 2 sẽ là:", r2.filter((c) => c.id !== "X").map((c) => c.id).join(" "), "(7 cấu hình, mất A8 lẫn X)");
// Ca x xếp trên t về khoá 1 (không đạt động cơ+BĐK) nhưng tổng không đạt nhiều hơn.
const B = [0, 0, 0, 0, 0, 0, 0].map((n, k) => mkc(`B${k + 1}`, `n${k}`, n));
const tAll = (c, s) => ({ c, s });
const xs = [...B.map((c) => tAll(c, [0, 0, 0, 0, 0, 0, 0])), tAll(mkc("Y", "n0", 0), [0, 3, 0, 0, 0, 0, 0]), tAll(mkc("T", "z", 0), [1, 0, 0, 0, 0, 0, 0])];
const posOf = new Map(xs.map((x, j) => [x.c, { x, j }]));
const r3 = M.keepEight(xs.filter((x) => x.c.id !== "Y"), [xs[7].c], posOf).map((x) => x.c.id);
console.log("Y [0 kđ động cơ/BĐK, 3 kđ đầu phát] xếp trên T [1 kđ động cơ] nhưng tổng 3 > 1:", r3.join(" "));
