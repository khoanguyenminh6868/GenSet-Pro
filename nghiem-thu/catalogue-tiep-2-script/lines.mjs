// In các dòng có model của một đoạn chữ -table (từ dòng a tới b): số ô, ô model, và với dòng 11 ô có thêm ô xi lanh.
// node lines.mjs <chữ> <a> <b>
import fs from "node:fs";
const [f, a, b] = process.argv.slice(2);
const L = fs.readFileSync(f, "utf8").split("\n");
const M = /^SC\d+[A-Z]+$/;
const cnt = {};
for (let i = +a - 1; i < +b; i++) {
  const l = L[i].trim();
  if (!l.startsWith("|")) continue;
  const c = l.split("|").slice(1).map((x) => x.trim()); if (c.at(-1) === "") c.pop();
  const ms = c.map((x, j) => (M.test(x) ? j : -1)).filter((j) => j >= 0);
  if (!ms.length) continue;
  cnt[c.length] = (cnt[c.length] || 0) + 1;
  console.log(`${i + 1}\t${c.length}\t${ms.map((j) => `${j}:${c[j]}`).join(" ")}\t${c.length === 11 || c.length === 12 ? c[5] + " " + c[2] + "/" + c[3] + " " + c[4] : ""}`);
}
console.error(JSON.stringify(cnt));
