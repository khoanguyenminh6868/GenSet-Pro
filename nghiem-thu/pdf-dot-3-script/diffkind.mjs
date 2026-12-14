// node diffkind.mjs <diffpairs.tsv> — mỗi ô khác: "so-khac" (số khác), "co-khong" (bản này có, bản kia không), "chu-khac"
// (cùng số, khác cách viết / đơn vị / chữ); đếm tổ máy chỉ có loại "chu-khac".
import fs from "node:fs";
const rows = fs.readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean).slice(1).map((l) => l.split("\t"));
const nums = (v) => (String(v).match(/\d+(?:\.\d+)?/g) || []).map(Number).join(",");
const by = new Map(), cnt = {};
for (const r of rows) {
  const vs = r[4].split(" ↔ ");
  const k = vs.includes("(không có)") ? "co-khong" : new Set(vs.map(nums)).size === 1 ? "chu-khac" : "so-khac";
  cnt[k] = (cnt[k] || 0) + 1;
  const g = `${r[0]}|${r[1]}`; if (!by.has(g)) by.set(g, new Set()); by.get(g).add(k);
}
const only = [...by].filter(([, s]) => s.size === 1 && s.has("chu-khac")).map(([g]) => g);
const noNum = [...by].filter(([, s]) => !s.has("so-khac")).map(([g]) => g);
console.log(JSON.stringify(cnt), `tổ máy ${by.size}; chỉ khác cách viết: ${only.length} ${only.join(" ")}; không số nào khác (chỉ có/không + cách viết): ${noNum.length} ${noNum.join(" ")}`);
