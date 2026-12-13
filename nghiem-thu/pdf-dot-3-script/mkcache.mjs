// node mkcache.mjs <text dir> <id> <out dir> <urls out> — thư mục cache cho sheet-datasheets --text-cache: <tên tệp của URL>.txt
// = chữ của dòng HTTP 200 (_index.tsv cột 7). Hai URL cùng tên tệp: chỉ URL đầu vào cache, URL sau ghi ra "trung" (lượt riêng).
import fs from "node:fs";
import path from "node:path";
const [, , dir, id, out, urlsOut] = process.argv;
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const rows = fs.readFileSync(path.join(dir, id, "_index.tsv"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")).filter((r) => r[1] === "200");
const seen = new Map(), urls = [], dup = [];
for (const r of rows) {
  const base = decodeURIComponent(new URL(r[0]).pathname.split("/").pop()).replace(/\.pdf$/i, "");
  if (seen.has(base)) { dup.push(`${r[0]}\t${seen.get(base)}`); continue; }
  seen.set(base, r[0]);
  if (!fs.existsSync(path.join(dir, id, r[6] + ".txt"))) { dup.push(`${r[0]}\tKHÔNG CÓ CHỮ ${r[6]}`); continue; }
  fs.copyFileSync(path.join(dir, id, r[6] + ".txt"), path.join(out, base + ".txt"));
  urls.push(r[0]);
}
fs.writeFileSync(urlsOut, urls.join("\n") + "\n");
console.log(`${id}: ${urls.length} tờ vào cache, ${dup.length} trùng tên tệp`);
for (const d of dup) console.log("  trung\t" + d);
