// node stddiff.mjs <dirA> <dirB> [out.tsv]: so từng doc bản chuẩn A ↔ B theo nội dung: doc thêm / mất / đổi + đường dẫn trường đổi
import fs from "node:fs"; import path from "node:path";
const [, , A, B, OUT] = process.argv;
const la = new Set(fs.readdirSync(A)), lb = new Set(fs.readdirSync(B));
const out = []; let same = 0, add = 0, rem = 0, chg = 0;
const walk = (a, b, p, acc) => {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b) && !Array.isArray(a)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + "." + k, acc);
  } else acc.push(`${p}: ${JSON.stringify(a)?.slice(0, 90)} → ${JSON.stringify(b)?.slice(0, 90)}`);
};
for (const f of la) {
  if (!lb.has(f)) { rem++; out.push(`MẤT\t${f}`); continue; }
  const ta = fs.readFileSync(path.join(A, f), "utf8"), tb = fs.readFileSync(path.join(B, f), "utf8");
  if (ta === tb) { same++; continue; }
  chg++; const acc = []; walk(JSON.parse(ta), JSON.parse(tb), "", acc);
  out.push(`ĐỔI\t${f}\t${acc.slice(0, 6).join(" ¦ ")}${acc.length > 6 ? ` … (+${acc.length - 6})` : ""}`);
}
for (const f of lb) if (!la.has(f)) { add++; out.push(`THÊM\t${f}`); }
if (OUT) fs.writeFileSync(OUT, out.join("\n") + "\n");
console.log({ A: la.size, B: lb.size, same, chg, add, rem });
