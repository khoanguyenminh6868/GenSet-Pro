// Soát mọi dòng n5009 với chữ -table: mỗi dòng phải dựng lại được từ đúng một mảnh dòng chữ (16 ô SC/SYC/SSM theo KEEP16,
// 12 ô SYM theo KEEP12; dòng 17/18 ô = 16 ô cuối; 28 ô = 16 + 12). node chk-5009.mjs <cn> <chữ -table>
import fs from "node:fs";
const [cnF, txtF] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync(cnF, "utf8"));
const KEEP16 = [0, 1, 2, 3, 4, 10, 15, 5, 6, 7, 8, 9, 11, 12, 13], KEEP12 = [0, 1, 2, 3, 4, 6, 11, 5, 7, 8, 9];
const pieces = [];
for (const l of fs.readFileSync(txtF, "utf8").split("\n").map((x) => x.trim()).filter((x) => x.startsWith("|"))) {
  const c = l.split("|").slice(1).map((x) => x.trim()); if (c.at(-1) === "") c.pop();
  if (c.length === 16) pieces.push(["16", c]);
  if (c.length === 12) pieces.push(["12", c]);
  if (c.length === 17 || c.length === 18) pieces.push(["16", c.slice(c.length - 16)]);
  if (c.length === 28) pieces.push(["16", c.slice(0, 16)], ["12", c.slice(16)]);
}
let ok = 0, bad = 0;
for (const t of S.specTables.filter((t) => t.n === 5009)) {
  const ym = /SYM/.test(t.title);
  for (const r of t.rows) {
    const hit = pieces.filter(([w, c]) => w === (ym ? "12" : "16") && `| ${(ym ? KEEP12 : KEEP16).map((i) => c[i]).join(" | ")}` === r);
    if (hit.length === 1) ok++; else { bad++; console.log("LỆCH", hit.length, t.title, r); }
  }
  console.log(t.title, t.rows.length, "|", t.header[0].split("|").length - 1, "cột");
}
console.log(`n5009: ${ok} khớp, ${bad} lệch`);
