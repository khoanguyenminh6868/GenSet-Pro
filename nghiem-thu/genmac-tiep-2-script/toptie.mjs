// node toptie.mjs <main.json> <br.json> <top30.tsv>: mỗi lượt, cặp (A vào, ra) cùng động cơ: điểm A (nhánh), điểm ra (main), thứ tự trong `all` nhánh
import fs from "node:fs";
const [A, B, T] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const rows = fs.readFileSync(T, "utf8").trim().split("\n").map((l) => l.split("\t"));
const by = new Map();
for (const r of rows) (by.get(r[0]) || by.set(r[0], []).get(r[0])).push(r);
const idx = (x, k, v) => (x[k]?.all || []).findIndex((p) => p[0] === v);
const scoreOf = (x, k, v) => (x[k]?.all || []).find((p) => p[0] === v)?.[1];
const st = {};
for (const [k, rs] of by) {
  const ins = rs.filter((r) => r[1] === "+"), outs = rs.filter((r) => r[1] === "-");
  for (const o of outs) {
    const eng = o[3].split("|")[1];
    const i = ins.find((r) => r[3].split("|")[1] === eng) || ins[0];
    const sA = scoreOf(b, k, i[3]), sO = scoreOf(a, k, o[3]);
    const ord = idx(b, k, o[3]) < 0 ? "ra không còn ở nhánh" : idx(b, k, i[3]) < idx(b, k, o[3]) ? "A đứng trước" : "A đứng sau";
    const key = `${o[2][0]} ${i[3].split("|")[1] === eng ? "cùng động cơ" : "khác động cơ"} ${sA === sO ? "điểm bằng" : sA > sO ? "A điểm cao hơn" : "A điểm thấp hơn"} ${ord}`;
    st[key] = (st[key] || 0) + 1;
    if (o[2][0] === "B" || i[3].split("|")[1] !== eng) console.log([k, o[2][0], sO, sA, o[3].slice(0, 70), "→", i[3].slice(0, 80)].join("\t"));
  }
}
console.log(JSON.stringify(st, null, 1));
