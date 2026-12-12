// Tải trang danh mục rồi trang máy của keypower.com vào bộ đệm (nghỉ 700 ms giữa hai lần; 403 / 429 thì dừng hẳn).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { get } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
const DIR = path.dirname(fileURLToPath(import.meta.url)), C = path.join(DIR, "cache");
fs.mkdirSync(C, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fileOf = (u) => path.join(C, new URL(u).pathname.slice(1).replace(/[^\w.-]/g, "_") + ".html");
const errors = [];
async function load(u) {
  const f = fileOf(u);
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8");
  for (let k = 0; k < 2; k++) {
    await sleep(700);
    try { const p = await get(u); fs.writeFileSync(f, `<!--URL ${p.url}-->\n` + p.html); return p.html; }
    catch (e) { if (/HTTP (403|429)/.test(e.message)) { console.log("DỪNG", u, e.message); process.exit(3); } if (k) { errors.push([u, e.message]); console.log("x", u, e.message); } }
  }
  return null;
}
const locs = [...fs.readFileSync(path.join(DIR, "sitemap.xml.txt"), "utf8").matchAll(/<loc>\s*([^<\s]+)/g)].map((m) => m[1]);
const cats = [...new Set(locs.filter((u) => /\/[56]0hz_c\d+$/.test(u)))];
const list = [];
for (const c of cats) {
  const h = await load(c); if (!h) continue;
  const total = Number((h.match(/A total of\s*<span>\s*(\d+)/) || [, 1])[1]);
  list.push(c); for (let i = 2; i <= total; i++) { await load(`${c}_${i}`); list.push(`${c}_${i}`); }
  console.log(c, "trang", total);
}
fs.writeFileSync(path.join(DIR, "cats.txt"), list.join("\n") + "\n");
const prods = [...new Set(locs.filter((u) => /_p\d+\.html$/.test(u)))];
console.log("danh mục", list.length, "trang máy", prods.length);
let i = 0; for (const p of prods) { await load(p); if (++i % 100 === 0) console.log("máy", i); }
fs.writeFileSync(path.join(DIR, "errors.json"), JSON.stringify(errors));
console.log("XONG lỗi", errors.length);
