// So top 30: gốc ↔ nhánh. Mỗi dòng vào / ra được phân loại bằng danh sách `all` (mọi ứng viên + điểm) của hai bên.
//   node cmp-top.mjs main.json branch.json out.tsv <regex NCC/động cơ "dữ liệu đổi">
import fs from "node:fs";
const [fa, fb, outf, changedRe] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8"));
const CH = new RegExp(changedRe || "$^");
const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])].sort();
const rows = []; const sum = { luotDoi: 0, luotChiDoiCho: 0, vao: 0, ra: 0, loi: 0, khongGiaiThich: 0, luot: keys.length };
const cat = {};
const bump = c => { cat[c] = (cat[c] || 0) + 1; };
for (const k of keys) {
  const a = A[k], b = B[k];
  if (!a || !b || a.error || b.error) { sum.loi++; rows.push([k, "LỖI", "", "", "", "", JSON.stringify({ a: a?.error, b: b?.error })].join("\t")); continue; }
  const ta = a.top, tb = b.top;
  const sa = new Set(ta), sb = new Set(tb);
  const ins = tb.filter(x => !sa.has(x)), outs = ta.filter(x => !sb.has(x));
  const same = ins.length === 0 && outs.length === 0;
  const scoreA = new Map(a.all), scoreB = new Map(b.all);
  const topScoreChange = !same || ta.some((x, i) => a.topScore[i] !== b.topScore[tb.indexOf(x)] && tb.indexOf(x) >= 0);
  if (same && JSON.stringify(ta) === JSON.stringify(tb) && JSON.stringify(a.topScore) === JSON.stringify(b.topScore)) continue;
  if (same) { sum.luotChiDoiCho++; rows.push([k, "chỉ đổi chỗ / điểm", "", "", "", "", ""].join("\t")); continue; }
  sum.luotDoi++;
  const minB = Math.min(...b.topScore), minA = Math.min(...a.topScore);
  for (const x of ins) {
    sum.vao++;
    const sA = scoreA.get(x), sB = scoreB.get(x);
    let why;
    if (sA === undefined) why = "A1 dòng mới trong ứng viên của nhánh (không có ở gốc)";
    else if (sA !== sB) why = `A2 có ở gốc, điểm đổi ${sA}→${sB}`;
    else why = `A3 có ở gốc, điểm bằng ${sA}: được vào do dòng khác ra / nhường chỗ`;
    const chg = CH.test(x);
    bump(why.slice(0, 2) + (chg ? "+dữ liệu đổi" : "+NCC khác"));
    rows.push([k, "VÀO", x, sA ?? "", sB ?? "", why, chg ? "thuộc dữ liệu đổi" : "NCC / động cơ khác"].join("\t"));
  }
  for (const x of outs) {
    sum.ra++;
    const sA = scoreA.get(x), sB = scoreB.get(x);
    let why;
    if (sB === undefined) why = "B1 không còn trong ứng viên của nhánh (dòng bị xoá / đổi khoá / bị loại)";
    else if (sA !== sB) why = `B2 vẫn có ở nhánh, điểm đổi ${sA}→${sB}`;
    else why = `B3 vẫn có ở nhánh, điểm bằng ${sA}: bị đẩy khỏi top`;
    const chg = CH.test(x);
    bump(why.slice(0, 2) + (chg ? "+dữ liệu đổi" : "+NCC khác"));
    rows.push([k, "RA", x, sA ?? "", sB ?? "", why, chg ? "thuộc dữ liệu đổi" : "NCC / động cơ khác"].join("\t"));
  }
}
fs.writeFileSync(outf, ["lượt\tloại\tdòng\tđiểm gốc\tđiểm nhánh\tlý do máy\tghi chú", ...rows].join("\n"));
console.log(JSON.stringify(sum), JSON.stringify(cat));
