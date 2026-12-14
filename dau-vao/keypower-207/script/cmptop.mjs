// So top 30 hai lượt đo do-gop: node cmptop.mjs a.json b.json out.tsv
import fs from "node:fs";
const [fa, fb, out] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8"));
const sid = (k) => k.split("|")[0];
let runs = 0, same = 0, setChg = 0, orderChg = 0, err = 0, allChg = 0;
const c = { topInKp: 0, topInOther: 0, topOutKp: 0, topOutOther: 0, allAddKp: 0, allAddOther: 0, allDropKp: 0, allDropOther: 0 };
const lines = [["lượt", "loại", "dòng (NCC|khoá)", "ghi chú"]];
for (const k of Object.keys(A)) {
  const a = A[k], b = B[k];
  if (!b || a.error || b.error) { err++; continue; }
  runs++;
  a.all = a.all.map((x) => (Array.isArray(x) ? x[0] : x)); b.all = b.all.map((x) => (Array.isArray(x) ? x[0] : x));
  const sa = new Set(a.all), sb = new Set(b.all);
  for (const x of b.all) if (!sa.has(x)) { sid(x) === "keypower" ? c.allAddKp++ : c.allAddOther++; if (sid(x) !== "keypower") lines.push([k, "all: thêm (NCC khác)", x, ""]); }
  const drop = a.all.filter((x) => !sb.has(x));
  for (const x of drop) { sid(x) === "keypower" ? c.allDropKp++ : c.allDropOther++; lines.push([k, `all: mất (${sid(x) === "keypower" ? "keypower" : "NCC khác"})`, x, ""]); }
  if (a.all.length !== b.all.length || drop.length) allChg++;
  if (JSON.stringify(a.top) === JSON.stringify(b.top)) { same++; continue; }
  const i = b.top.filter((x) => !a.top.includes(x)), o = a.top.filter((x) => !b.top.includes(x));
  if (!i.length && !o.length) { orderChg++; continue; }
  setChg++;
  for (const x of i) { sid(x) === "keypower" ? c.topInKp++ : c.topInOther++; lines.push([k, "top: vào", x, sid(x) === "keypower" ? "keypower" : ""]); }
  for (const x of o) { sid(x) === "keypower" ? c.topOutKp++ : c.topOutOther++; lines.push([k, "top: ra", x, sb.has(x) ? "bị đẩy (vẫn qua lọc)" : "bị LOẠI"]); }
}
console.log({ runs, err, same, orderOnly: orderChg, setChanged: setChg, allChanged: allChg, ...c });
fs.writeFileSync(out, lines.map((r) => r.join("\t")).join("\n") + "\n");
