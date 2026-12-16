// Soát: so top 30 giữa hai lượt do-gop (A = main, B = main + 3 PR), giải thích từng dòng vào / ra.
// node top30cmp.mjs A.json B.json <thư mục cây B> <recsA.jsonl> <recsB.jsonl> out.tsv
import fs from "node:fs";
const [fa, fb, , ra, rb, out] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8"));
const rows = [];
const cnt = { luot: 0, luotTopDoi: 0, vao: 0, ra: 0, vaoSaonon: 0, vaoSenci: 0, vaoKhac: 0, raKhac: 0, diemTopDoi: 0, loi: 0 };
const ncc = (k) => k.split("|")[0];
for (const id of Object.keys(A)) {
  const a = A[id], b = B[id];
  cnt.luot++;
  if (!a || !b || a.error || b.error) { if (JSON.stringify(a?.error) !== JSON.stringify(b?.error)) { cnt.loi++; rows.push([id, "LỖI", "", JSON.stringify(a?.error) + " → " + JSON.stringify(b?.error)].join("\t")); } continue; }
  const ta = a.top, tb = b.top;
  const sa = new Set(ta), sb = new Set(tb);
  const vao = tb.filter((x) => !sa.has(x)), ra_ = ta.filter((x) => !sb.has(x));
  const mapA = new Map(a.all), mapB = new Map(b.all);
  if (vao.length || ra_.length) cnt.luotTopDoi++;
  else if (JSON.stringify(ta) !== JSON.stringify(tb)) cnt.diemTopDoi++;
  for (const k of vao) {
    cnt.vao++;
    const loai = !mapA.has(k) ? (["saonon", "senci"].includes(ncc(k)) ? "dòng mới của NCC (không có ở main)" : "dòng NCC khác mới vào danh sách ứng viên") : mapA.get(k) !== mapB.get(k) ? `đã có, đổi điểm ${mapA.get(k)}→${mapB.get(k)}` : "đã có ở danh sách ứng viên, vào top do ranh (có dòng khác ra / đổi chỗ)";
    if (ncc(k) === "saonon") cnt.vaoSaonon++; else if (ncc(k) === "senci") cnt.vaoSenci++; else cnt.vaoKhac++;
    rows.push([id, "+", loai, k].join("\t"));
  }
  for (const k of ra_) {
    cnt.ra++;
    const inB = mapB.has(k);
    const loai = !inB ? "dòng mất khỏi danh sách ứng viên (bị loại)" : mapA.get(k) !== mapB.get(k) ? `còn, đổi điểm ${mapA.get(k)}→${mapB.get(k)}` : "còn ở danh sách ứng viên cùng điểm, bị đẩy khỏi top 30 (ranh)";
    if (!["saonon", "senci"].includes(ncc(k))) cnt.raKhac++;
    rows.push([id, "-", loai, k].join("\t"));
  }
}
console.log(JSON.stringify(cnt));
fs.writeFileSync(out, "lượt\t+/-\tgiải thích\tdòng\n" + rows.join("\n") + "\n");
