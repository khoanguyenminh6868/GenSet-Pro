// node xep.mjs <wt mã> <thư mục text> <id> [--detail] — tóm tắt chữ PDF của một NCC để xếp loại (bước 2):
// tờ ảnh (< 200 ký tự / trang), nhóm chữ giống hệt, tờ có tên tổ máy web (khớp trọn từ theo gensetKeyOf), cụm dòng đầu.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
const [, , wt, dir, id] = process.argv;
const detail = process.argv.includes("--detail");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const web = new Set(C.fromSupplier(s).map((o) => o.genset).filter(Boolean).map((g) => C.gensetKeyOf(g)).filter((k) => k.length >= 3));
const idx = fs.readFileSync(path.join(dir, id, "_index.tsv"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
const st = {}; for (const r of idx) st[r[1].replace(/:.*/, "")] = (st[r[1].replace(/:.*/, "")] || 0) + 1;
const ok = idx.filter((r) => r[1] === "200");
const hash = new Map(), heads = new Map();
let img = 0, withWeb = 0, multiWeb = 0;
const rows = [];
for (const r of ok) {
  const t = fs.readFileSync(path.join(dir, id, r[6] + ".txt"), "utf8");
  const pages = +r[4] || 1, cpp = t.replace(/\s|\|/g, "").length / pages;
  const h = crypto.createHash("sha1").update(t).digest("hex");
  hash.set(h, (hash.get(h) || 0) + 1);
  const words = new Set(t.split(/[\s|，,；;:：()（）]+/).filter(Boolean).map((w) => C.gensetKeyOf(w)));
  const hits = [...web].filter((k) => words.has(k));
  if (cpp < 200) img++;
  else if (hits.length) { withWeb++; if (hits.length > 2) multiWeb++; }
  const head = t.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 2).join(" ¦ ").replace(/\d+(\.\d+)?/g, "#").slice(0, 90);
  heads.set(head, (heads.get(head) || 0) + 1);
  rows.push([r[6], pages, Math.round(cpp), hits.length, hits.slice(0, 4).join(","), head]);
}
const dupTexts = [...hash.values()].filter((n) => n > 1).reduce((a, n) => a + n - 1, 0);
console.log(`${id}: link ${idx.length} ${JSON.stringify(st)} | web model ${web.size} | tờ đọc ${ok.length}, ảnh ${img}, chữ trùng thừa ${dupTexts}, tờ có tên model web ${withWeb} (>2 tên: ${multiWeb})`);
for (const [h, n] of [...heads].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`   ${n}× ${h}`);
if (detail) for (const r of rows) console.log("  ", r.join("\t"));
