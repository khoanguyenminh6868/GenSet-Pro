// node topscore.mjs <main.json> <br.json> <top30.tsv>: điểm của từng dòng vào (nhánh) / ra (main, và nhánh nếu còn trong `all`); tóm theo cặp
import fs from "node:fs";
const [A, B, T] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const rows = fs.readFileSync(T, "utf8").trim().split("\n").map((l) => l.split("\t"));
const sc = (x, k, v) => { const r = (x[k]?.all || []).find((p) => p[0].startsWith(v.slice(0, 240)) || v.startsWith(p[0].slice(0, 240))); return r ? r[1] : null; };
const stat = {};
const out = [];
for (const r of rows) {
  const [k, s, why, v] = r;
  const sm = sc(a, k, v), sb = sc(b, k, v);
  out.push([k, s, why[0], sm ?? "∅", sb ?? "∅", v.slice(0, 90)].join("\t"));
  const key = `${why[0]}${s} main→nhánh ${sm == null ? "∅" : "có"}→${sb == null ? "∅" : "có"}${sm != null && sb != null ? (sb > sm ? " tăng" : sb < sm ? " giảm" : " bằng") : ""}`;
  stat[key] = (stat[key] || 0) + 1;
}
console.log(JSON.stringify(stat, null, 1));
fs.writeFileSync(T.replace(/\.tsv$/, "-score.tsv"), out.join("\n") + "\n");
