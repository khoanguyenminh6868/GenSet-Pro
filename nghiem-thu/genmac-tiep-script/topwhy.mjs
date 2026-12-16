// mỗi dòng vào / ra của top30.tsv: điểm ở main ↔ nhánh (từ `all`, khoá genmac nhánh bỏ ô cm3), có trong `all` không, dòng thứ 30
import fs from "node:fs";
const [A, B, T] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const key = (v) => { if (!v.startsWith("genmac|")) return v; const i = v.indexOf("||"), c = v.slice(i + 2).split("|"); return c.length >= 9 ? `${v.slice(0, i)}||${[...c.slice(0, -2), c[c.length - 1]].join("|")}` : v; };
for (const l of fs.readFileSync(T, "utf8").trim().split("\n")) {
  const [k, s, why, row] = l.split("\t");
  if (s === "=") { console.log(l); continue; }
  const ma = new Map((a[k].all || []).map(([r, p]) => [r, p])), mb = new Map((b[k].all || []).map(([r, p]) => [key(r), p]));
  const full = [...ma.keys(), ...mb.keys()].find((r) => r.startsWith(row)) || row;
  console.log([k, s, why, `main ${ma.get(full) ?? "∅"} nhánh ${mb.get(full) ?? "∅"} | hạng30 ${a[k].topScore[29]}→${b[k].topScore[29]}`, full.slice(0, 120)].join("\t"));
}
