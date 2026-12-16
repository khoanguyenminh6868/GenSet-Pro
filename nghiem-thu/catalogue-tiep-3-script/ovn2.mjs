// Bảng cũ n2020/2021/2029/2036–2039 (một dòng -layout) ↔ dòng ghép mới (catalogue-tiep-3 b): bảng cũ "chứa trọn" khi 16 ô cũ (tách theo
// khoảng trắng, bỏ chữ trang đứng trước model) bằng 16 ô của dòng ghép (hai dòng -table nối, ô "S2250EC 2250" tách hai) VÀ dòng ghi vào
// bảng n5009 = 15 ô `keep` của 16 ô đó. Script soát riêng, không dùng mã tác giả để dựng ô: tự ghép từ chữ -table.
// node ovn2.mjs <cn saonon.json> <chữ -table 2023>
import fs from "node:fs";
const [cnF, txtF] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync(cnF, "utf8"));
const L = fs.readFileSync(txtF, "utf8").split("\n").map((l) => l.trim());
const cells = (l) => l.replace(/^\|/, "").split("|").map((c) => c.trim());
const KEEP = [0, 1, 2, 3, 4, 10, 15, 5, 6, 7, 8, 9, 11, 12, 13];
const newRows = new Set(S.specTables.filter((t) => t.n === 5009).flatMap((t) => t.rows));
for (const n of [2020, 2021, 2029, 2036, 2037, 2038, 2039]) {
  const t = S.specTables.find((x) => x.n === n);
  const tok0 = t.rows[0].trim().split(/\s+/), mi = tok0.findIndex((x) => /^S\d+[A-Z]+$/.test(x));
  const old = tok0.slice(mi);
  // dòng -table chứa model: ô có model (có thể dính số) rồi ghép dòng ngay dưới
  const i = L.findIndex((l) => l.startsWith("|") && cells(l).some((c) => c.split(/\s+/)[0] === old[0]));
  let c = [...cells(L[i]), ...cells(L[i + 1])];
  const k = c.findIndex((x) => x.split(/\s+/)[0] === old[0]);
  c = c.slice(k).flatMap((x, j) => (j === 0 ? x.split(/\s+/) : [x]));
  const same = c.length === 16 && old.length === 16 && c.every((x, j) => x === old[j]);
  const w = `| ${KEEP.map((j) => c[j]).join(" | ")}`;
  console.log([n, old[0], same ? "16 ô cũ = 16 ô ghép" : `KHÁC: cũ ${old.join(" ")} ↔ ghép ${c.join(" ")}`, newRows.has(w) ? "dòng n5009 = keep" : `THIẾU dòng ${w}`].join("\t"));
}
