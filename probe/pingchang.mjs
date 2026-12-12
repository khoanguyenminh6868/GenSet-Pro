// Nhánh thử (bo-doc-4-ncc, 12/12/2026): lưu chữ trang sống của vài trang pingchang-yangzhou (đọc thường + Chromium), kèm số bảng
// tablesOf đọc được, để biết vì sao lượt cào 12/12 đọc 75 trang mà 0 bảng. Không PR, không merge.
import fs from "node:fs";
import path from "node:path";
const URLS = ["http://pcjx8.com/?list_11/100.html", "http://pcjx8.com/?list_11/52.html", "http://pcjx8.com/?list_11",
  // powerpack: trang máy lượt 12/12 đọc ở địa chỉ vòng /products/products/… mà không ra bảng; trang gốc để so.
  "https://www.powerpackgenerator.com/products/products/baudouin-diesel-generator-pg20-b.html", "https://www.powerpackgenerator.com/baudouin-diesel-generator-pg20-b.html"];
const out = path.join(process.cwd(), "probe", "pingchang");
fs.mkdirSync(out, { recursive: true });
const mod = await import(path.join(process.cwd(), "suppliers", "crawl-specs.mjs"));
const rows = [];
for (const [i, url] of URLS.entries()) {
  for (const how of ["plain", "render"]) {
    try {
      const r = how === "plain" ? await (async () => {
        const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", // UA của crawl-specs.mjs "Accept-Language": "en,zh-CN;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(path.join(out, `${i}-plain.raw.html`), buf);
        rows.push(`${url} plain: HTTP ${res.status} ${res.headers.get("content-type")} ${buf.length} byte, url cuối ${res.url}`);
        return mod.get(url);
      })() : await mod.getRendered(url);
      const text = mod.htmlToText(r.html);
      fs.writeFileSync(path.join(out, `${i}-${how}.txt`), `URL: ${url}\nFinal: ${r.url}\n\n${text}\n`);
      rows.push(`${url} ${how}: ${text.split("\n").length} dòng chữ, tablesOf ${mod.tablesOf(text).length} bảng`);
    } catch (e) { rows.push(`${url} ${how}: LỖI ${e.message}`); }
  }
}
await mod.closeBrowser();
fs.writeFileSync(path.join(out, "ket-qua.txt"), rows.join("\n") + "\n");
console.log(rows.join("\n"));
