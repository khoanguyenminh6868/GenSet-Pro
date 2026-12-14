// node top2.mjs <truoc.json> <sau.json> <out.tsv> — mọi lượt top 30 đổi: so từng hạng; dòng koten chuẩn hoá bằng cách cắt phần ô thêm
// (so tiền tố: khoá sau bắt đầu bằng khoá trước) và đổi tên mã đọc sai (KB60DS / KP180DS5 / KB30DS). In: lượt, loại, hạng, điểm trước/sau, dòng.
import fs from "node:fs";
const [, , af, bf, of] = process.argv;
const A = JSON.parse(fs.readFileSync(af, "utf8")), B = JSON.parse(fs.readFileSync(bf, "utf8"));
const out = [], cnt = {};
const same = (x, y) => x === y || (x.startsWith("koten-power|") && y.startsWith(x.replace(/\|+$/, "")));
for (const k of Object.keys(A)) {
  const a = A[k].top || [], b = (B[k] || {}).top || [], sa = A[k].topScore || [], sb = (B[k] || {}).topScore || [];
  if (JSON.stringify(a) === JSON.stringify(b)) continue;
  let kind;
  if (a.length === b.length && a.every((x, i) => same(x, b[i])) && JSON.stringify(sa) === JSON.stringify(sb)) kind = "chi-chu-khoa-dong-koten";
  else kind = "doi-that";
  cnt[kind] = (cnt[kind] || 0) + 1;
  if (kind === "chi-chu-khoa-dong-koten") { a.forEach((x, i) => { if (x !== b[i]) out.push([k, kind, i + 1, sa[i], sb[i], x, b[i]]); }); continue; }
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i] || sa[i] !== sb[i]) out.push([k, kind, i + 1, sa[i], sb[i], a[i] || "", b[i] || ""]);
}
fs.writeFileSync(of, ["luot\tloai\thang\tdiem_truoc\tdiem_sau\tdong_truoc\tdong_sau", ...out.map((r) => r.join("\t"))].join("\n") + "\n");
console.log(cnt, Object.keys(A).length, "lượt");
