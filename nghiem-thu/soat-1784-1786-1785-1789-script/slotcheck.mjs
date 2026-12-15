import fs from "node:fs";
const [, , A, B, NCC] = process.argv;
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const sup = (s) => s.split("|")[0], eng = (s) => s.split("|")[1];
let anomalies = [], oth = 0, explained = 0;
for (const id of Object.keys(a)) {
  const x = a[id], y = b[id]; if (JSON.stringify(x.top) === JSON.stringify(y.top)) continue;
  const A_ = new Set(x.top), B_ = new Set(y.top);
  const ra = x.top.filter((r) => !B_.has(r)), vao = y.top.filter((r) => !A_.has(r));
  const oRa = ra.filter((r) => sup(r) !== NCC), oVao = vao.filter((r) => sup(r) !== NCC);
  if (!oRa.length && !oVao.length) continue; oth++;
  const gIn = vao.length - oVao.length, gOut = ra.length - oRa.length;
  const engNew = new Set(vao.filter((r) => sup(r) === NCC).map(eng));
  // giải thích từng dòng NCC khác: ra → (a) cùng động cơ với dòng NCC của PR vào, hoặc (b) số dòng NCC của PR trong top tăng (trần / ranh)
  const why = [];
  for (const r of oRa) why.push(engNew.has(eng(r)) ? "cùng động cơ với dòng PR vào" : gIn > gOut ? "nhường chỗ (PR thêm dòng vào top)" : "KHÔNG GIẢI THÍCH");
  for (const r of oVao) why.push(gOut > gIn || y.top.length > x.top.length ? "vào chỗ PR bớt dòng / top dài hơn" : "KHÔNG GIẢI THÍCH");
  if (why.includes("KHÔNG GIẢI THÍCH")) anomalies.push(`${id} gIn=${gIn} gOut=${gOut} oRa=${oRa.length} oVao=${oVao.length} lenA=${x.top.length} lenB=${y.top.length}\n   ra: ${oRa.map((r) => r.slice(0, 60)).join(" ; ")}\n   vào: ${oVao.map((r) => r.slice(0, 60)).join(" ; ")}`);
  else explained++;
}
console.log({ lượtCóDòngNCCKhác: oth, giảiThíchĐược: explained, khôngGiảiThích: anomalies.length });
console.log(anomalies.join("\n"));
