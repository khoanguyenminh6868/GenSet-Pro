// Gộp bảng của báo cáo ctl-hsmt-c.tsv (cột `bang` đầu): A-la-doi (mọi lá check BĐK đổi khi chạy lại check có bản chuẩn, KHÔNG có cột
// yêu cầu HSMT), B-ten-nguon (mọi tên nguồn bản chuẩn nhận id ngoài bảng web), C-doc-phan-tich (mọi dòng BĐK của Phân tích: kết quả
// bộ đọc từng vế, không chữ HSMT).   node tsv.mjs <c6.tsv> <srcmap.tsv> <an.tsv> <out.tsv>
import fs from "node:fs";
const [a, b, c, out] = process.argv.slice(2);
const rows = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
const A = rows(a), B = rows(b), C = rows(c);
const drop = A[0].indexOf("yeu_cau");
const lines = [["bang", ...A[0].filter((_, i) => i !== drop)].join("\t"), ...A.slice(1).map((r) => ["A-la-doi", ...r.filter((_, i) => i !== drop)].join("\t")),
  ["bang", ...B[0]].join("\t"), ...B.slice(1).map((r) => ["B-ten-nguon", ...r].join("\t")),
  ["bang", ...C[0]].join("\t"), ...C.slice(1).map((r) => ["C-doc-phan-tich", ...r].join("\t"))];
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(A.length - 1, B.length - 1, C.length - 1);
