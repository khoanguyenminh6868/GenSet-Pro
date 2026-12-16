// node gen.mjs <wt> <old.tsv>: mục ngoại lệ (nguyên văn + dòng ghi) cho dòng catalogue của các bảng Tìm NCC cũ còn giữ (bỏ G11KS-M5)
import fs from "node:fs";
import path from "node:path";
const [wt, oldTsv] = process.argv.slice(2);
const text = fs.readFileSync(path.join(wt, "suppliers/sources/genmac/5001.md"), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const lines = text.split(/\r?\n/).map((l) => l.trim());
const gens = [...new Set(fs.readFileSync(oldTsv, "utf8").trim().split("\n").map((r) => r.split("\t")[6].split("/")[0]))].filter((g) => g !== "INFINITY G11KS-M5");
const cellsOf = (l) => l.replace(/^\|/, "").split("|").map((c) => c.trim());
const out = [];
for (const g of gens) {
  const [a, b] = [g.split(" ")[0], g.split(" ").slice(1).join(" ")];
  const at = lines.flatMap((l, i) => (l.startsWith(`| ${g} |`) || l.startsWith(`| ${a} | ${b} |`) ? [i] : []));
  if (at.length !== 1) { console.error("!!", g, at.length); continue; }
  const i = at[0], two = /^\| diesel \|/i.test(lines[i + 1] || "");
  const src = two ? [lines[i], lines[i + 1]] : [lines[i]];
  let c = src.flatMap(cellsOf);
  if (!/\d/.test(c[0])) c = [`${c[0]} ${c[1]}`, ...c.slice(2)];
  c = c.flatMap((x) => { const m = x.match(/^(?:(\S+) )?(1500) (diesel)$/i); return m ? [m[1], m[2], m[3]].filter(Boolean) : [x]; });
  if (c.length !== 15) console.error("!! ô", g, c.length);
  out.push([...src, `| ${c.join(" | ")}`]);
}
for (const e of out) console.log(`    ${JSON.stringify(e).replace(/","/g, '", "')},`);
console.error(out.length);
