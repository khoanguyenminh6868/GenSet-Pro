// Kiểm 12 dòng + 1 dòng model của n5001 với VĂN BẢN THÔ pdftotext (không dùng phần liệt kê đầu tệp do bộ đọc dựng).
import fs from "node:fs";
const root = process.argv[2];
const j = JSON.parse(fs.readFileSync(`${root}/suppliers/cn/cgm-italia.json`, "utf8"));
const L = fs.readFileSync(`${root}/suppliers/sources/cgm-italia/5001.md`, "utf8").split("\n").map((l) => l.trim());
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim());
const lstEnd = L.findIndex((l, i) => i > 8 && !l.startsWith("|") && l !== "") ; // hết phần liệt kê đầu tệp
const rows = j.specTables.filter((t) => t.n === 5001).flatMap((t) => t.rows);
const out = [["model", "động cơ", "kết quả", "chi tiết"]]; let ok = 0;
for (const r of rows) {
  const c = cells(r), head = c.slice(0, 6);
  const hits = [];
  L.forEach((l, i) => { if (i <= lstEnd + 1) return; if (!l.startsWith("|")) return; const x = cells(l); const tail = x.slice(-6); if (x.length >= 6 && tail.every((v, k) => v === head[k]) ) hits.push(i); });
  if (!hits.length) { out.push([c[0], c[5], "LỆCH", "không thấy 6 ô model cuối một dòng thô"]); continue; }
  if (hits.length > 1) out.push([c[0], c[5], "LƯU Ý", "6 ô model xuất hiện " + hits.length + " lần ở dòng " + hits.map((h) => h + 1).join(",")]);
  const data = cells(L[hits[0] + 1] || "").slice(0, 13);
  if (c.length === 6) { out.push([c[0], c[5], "khớp", `chỉ dòng model; dòng sau: ${data.slice(0, 4).join("|")}`]); ok++; continue; }
  const good = data.length === 13 && data.every((v, k) => v === c[6 + k]);
  out.push([c[0], c[5], good ? "khớp" : "LỆCH", good ? `dòng ${hits[0] + 2}` : `${data.join("|")} ↔ ${c.slice(6).join("|")}`]); if (good) ok++;
}
console.log(out.map((x) => x.join("\t")).join("\n")); console.log("khớp", ok, "/", rows.length);
fs.writeFileSync(process.argv[3], out.map((x) => x.join("\t")).join("\n") + "\n");
