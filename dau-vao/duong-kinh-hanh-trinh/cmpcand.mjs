import fs from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
let ch = 0, nw = 0; const geoCh = [];
for (const k of new Set([...Object.keys(a.geo), ...Object.keys(b.geo)])) { const x = a.geo[k] || [0, 0], y = b.geo[k] || [0, 0]; if (x[0] !== y[0] || x[1] !== y[1]) { ch++; if (!a.geo[k]) nw++; geoCh.push(`${k} ${x.join("/")}→${y.join("/")}`); } }
console.log("geo (tốt/xấu) đổi ở", ch, "khoá; mới có dòng kiểm được:", nw);
console.log("khoá có dòng xấu mới:", geoCh.filter((s) => { const [, o, n] = s.match(/ (\d+\/\d+)→(\d+\/\d+)/); return +n.split("/")[1] > +o.split("/")[1]; }).join("; "));
for (const t of Object.keys(b.res)) {
  const A = a.res[t], B = b.res[t];
  const ta = A.top.map((x) => x[0]), tb = B.top.map((x) => x[0]);
  const out = ta.filter((x) => !tb.includes(x)), inn = tb.filter((x) => !ta.includes(x));
  const sa = new Map(A.top), sb = new Map(B.top), sc = tb.filter((x) => sa.has(x) && sa.get(x) !== sb.get(x));
  const da = new Map(A.dropped), db = new Map(B.dropped);
  const dch = [...new Set([...da.keys(), ...db.keys()])].filter((k) => da.get(k) !== db.get(k));
  console.log(`\n${t}: all ${A.all}→${B.all}; top30 rời ${out.length}, vào ${inn.length}, đổi điểm ${sc.length}, thứ tự giống: ${JSON.stringify(ta) === JSON.stringify(tb)}; dropped đổi ${dch.length}`);
  for (const k of dch.slice(0, 12)) console.log("   dropped", k, ":", da.get(k) ?? "-", "→", db.get(k) ?? "-");
  for (const k of out) console.log("   rời", k); for (const k of inn) console.log("   vào", k);
}
