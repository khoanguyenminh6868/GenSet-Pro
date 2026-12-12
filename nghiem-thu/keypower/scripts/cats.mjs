import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { htmlToText, tablesOf, pageTitle } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
const D = path.dirname(fileURLToPath(import.meta.url));
const fileOf = (u) => path.join(D, "cache", new URL(u).pathname.slice(1).replace(/[^\w.-]/g, "_") + ".html");
const locs = [...new Set([...fs.readFileSync(path.join(D, "sitemap.xml.txt"), "utf8").matchAll(/<loc>\s*([^<\s]+_p\d+\.html)/g)].map((m) => m[1]))];
const cats = fs.readFileSync(path.join(D, "cats.txt"), "utf8").trim().split("\n");
const hdr = {}, seen = new Map(), links = new Map(); let rows = 0, bad = 0;
const byCat = {};
for (const u of cats) { const h = fs.readFileSync(fileOf(u), "utf8"), ts = tablesOf(htmlToText(h)), t = pageTitle(h);
  const L = [...h.matchAll(/<tr class="oddrowcolor">[\s\S]*?href="([^"]+_p\d+\.html)"/g)].map((m) => m[1]);
  const n = ts.reduce((a, x) => a + x.rows.length, 0); rows += n; if (n !== L.length || ts.length !== 1) { bad++; console.log("lệch", u, ts.length, n, L.length); }
  for (const x of ts) hdr[x.header.join(" // ")] = (hdr[x.header.join(" // ")] || 0) + 1;
  (byCat[t] ||= { p: 0, r: 0 }).p++; byCat[t].r += L.length;
  L.forEach((l) => links.set(l.replace(/^https?:\/\/[^/]+/, ""), (links.get(l) || 0) + 1));
  if (/_c(33|40|66|52)$/.test(u)) console.log(t, ts[0]?.header, ts[0]?.rows.slice(0, 2));
}
console.log(hdr, "dòng", rows, "link khác nhau", links.size, "trang lệch", bad); console.log(byCat);
const sm = new Set(locs.map((u) => new URL(u).pathname));
console.log("trong danh mục không trong sitemap", [...links.keys()].filter((l) => !sm.has(l)));
const miss = [...sm].filter((l) => !links.has(l)); console.log("sitemap không trong danh mục", miss.length); console.log(miss.join("\n"));
