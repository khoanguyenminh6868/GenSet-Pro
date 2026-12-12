// node --test suppliers/crawl-queue.test.mjs — thứ tự đọc trang của crawl-specs.mjs (cao-keypower, 12/12/2026): keypower.com
// có 17 hãng động cơ mà lượt cào 28/10/2026 chỉ ra máy Yuchai (mục cuối menu), vì link có kW / kVA luôn lên đầu hàng đợi.
// Chạy cả tệp crawl-specs.mjs trên một trang giả lập ở 127.0.0.1 (bản sao trong thư mục tạm), nên test chạy được trên main.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as crawl from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sheet = (m, kw) => `<div>Model: ${m}</div><div>Prime Power (kW/kVA): ${kw}/${kw * 1.25}</div><div>Standby Power (kW/kVA): ${kw * 1.1}/${kw * 1.375}</div><div>Frequency: 50Hz</div><div>Fuel cons 100%(L/H): 7.1</div>`;
const CATS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"];
// Mỗi danh mục 30 máy; trang danh mục chỉ có link, trang máy có bảng thông số.
const shop = () => {
  const pages = { "/": CATS.map((c) => `<a href="/${c}-series">${c} series</a>`).join("") };
  for (const c of CATS) {
    pages[`/${c}-series`] = Array.from({ length: 30 }, (_, i) => `<a href="/${c}-${i + 1}0kw-generator.html">${c} ${i + 1}0kW generator</a>`).join("");
    for (let i = 1; i <= 30; i++) pages[`/${c}-${i}0kw-generator.html`] = `<title>${c} ${i}0kW</title><h1>${c} ${i}0kW</h1>${sheet(`${c}-${i}0`, i * 10)}`;
  }
  return pages;
};
const serve = async (pages, types = {}) => {
  const hits = [];
  const srv = http.createServer((q, r) => { hits.push(q.url); const b = pages[q.url]; r.writeHead(typeof b === "number" ? b : b == null ? 404 : 200, { "content-type": types[q.url] || "text/html" }); r.end(typeof b === "string" ? b : ""); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  srv.unref();
  return { site: `http://127.0.0.1:${srv.address().port}`, hits, close: () => srv.close() };
};
// Chạy crawl-specs.mjs thật trên một hồ sơ trong thư mục tạm; trả specs/<id>.json và thư mục.
const run = async (site, argv, { specs = null, files = {} } = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crawl-q-"));
  fs.mkdirSync(path.join(dir, "cn")); fs.mkdirSync(path.join(dir, "specs")); fs.mkdirSync(path.join(dir, "sources", "x"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "crawl-specs.mjs"), path.join(dir, "crawl-specs.mjs"));
  fs.writeFileSync(path.join(dir, "cn", "x.json"), JSON.stringify({ id: "x", website: site, sources: [] }));
  if (specs) fs.writeFileSync(path.join(dir, "specs", "x.json"), JSON.stringify(specs));
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), b);
  const out = await new Promise((ok, no) => execFile(process.execPath, [path.join(dir, "crawl-specs.mjs"), "x", ...argv.map((a) => a.replace("{dir}", dir))], (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so))));
  const f = path.join(dir, "specs", "x.json"), found = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  const read = (n) => fs.readFileSync(path.join(dir, "sources", "x", `${n}.md`), "utf8");
  return { out, found, read, drop: () => fs.rmSync(dir, { recursive: true, force: true }) };
};

test("ngân sách nhỏ: danh mục nào cũng có máy được đọc, chia gần đều", async () => {
  const s = await serve(shop()), r = await run(s.site, ["--max", "30"]);
  s.close(); r.drop();
  const per = CATS.map((c) => r.found.filter((t) => t.url.includes(`/${c}-`)).length);
  assert.ok(per.every((n) => n >= 2), `số máy mỗi danh mục: ${per}`);
  assert.ok(Math.max(...per) - Math.min(...per) <= 3, `số máy mỗi danh mục: ${per}`);
});

test("sitemap.xml: máy không trang nào dẫn tới vẫn được đọc, theo hãng động cơ trong địa chỉ", async () => {
  const pages = { "/": "<p>home</p>" }, makes = ["cummins", "perkins", "yuchai"];
  for (const m of makes) for (let i = 1; i <= 20; i++) pages[`/${i}0kw-${m}-generator.html`] = `<title>${m} ${i}0</title>${sheet(`${m}-${i}0`, i * 10)}`;
  const s = await serve(pages, { "/sitemap.xml": "application/xml" });
  pages["/sitemap.xml"] = `<urlset>${Object.keys(pages).map((p) => `<url><loc>${s.site}${p}</loc></url>`).join("\n")}</urlset>`;
  const r = await run(s.site, ["--max", "10"]);
  s.close(); r.drop();
  assert.deepEqual(makes.map((m) => r.found.filter((t) => t.url.includes(m)).length), [3, 3, 3]);
});

test("trang cũ lượt này chưa đọc tới thì giữ bảng; trang đã mất (404) thì bỏ", async () => {
  const s = await serve({ ...shop(), "/alpha-20kw-generator.html": 404 });
  const old = [["/cu-999kw-generator.html", 101], ["/alpha-10kw-generator.html", 102], ["/alpha-20kw-generator.html", 103]].map(([p, n]) => ({ n, url: s.site + p, title: "cũ", header: [], rows: [`Model: cu-${n}`] }));
  const files = Object.fromEntries(old.map((t) => [t.n, `URL: ${t.url}\nAccessed: 2026-10-28\n\n${t.rows[0]}\n`]));
  const r = await run(s.site, ["--max", "18"], { specs: old, files });
  s.close();
  const kept = r.found.filter((t) => t.url.endsWith("/cu-999kw-generator.html"));
  assert.equal(kept.length, 1);
  assert.match(r.read(kept[0].n), /Accessed: 2026-10-28\n\nModel: cu-101/);
  assert.equal(r.found.filter((t) => t.url.endsWith("/alpha-10kw-generator.html") && t.rows[0] === "Model: cu-102").length, 0, "trang đọc lại được thì lấy bảng mới");
  assert.ok(s.hits.includes("/alpha-20kw-generator.html"));
  assert.equal(r.found.filter((t) => t.url.endsWith("/alpha-20kw-generator.html")).length, 0, "404 thì bỏ bảng cũ");
  r.drop();
});

test("--urls: chỉ đọc đúng các trang trong tệp, theo thứ tự; trang từ chối (403) thì dừng", async () => {
  const pages = shop(); pages["/beta-20kw-generator.html"] = 403;
  const s = await serve(pages), f = path.join(os.tmpdir(), `crawl-urls-${process.pid}.txt`);
  fs.writeFileSync(f, ["/beta-10kw-generator.html", "/alpha-30kw-generator.html"].map((p) => s.site + p).join("\n") + "\n");
  const a = await run(s.site, ["--urls", f]);
  assert.deepEqual(a.found.map((t) => [t.n, new URL(t.url).pathname]), [[101, "/beta-10kw-generator.html"], [102, "/alpha-30kw-generator.html"]]);
  assert.equal(s.hits.length, 2);
  fs.writeFileSync(f, ["/beta-10kw-generator.html", "/beta-20kw-generator.html", "/alpha-30kw-generator.html"].map((p) => s.site + p).join("\n") + "\n");
  const b = await run(s.site, ["--urls", f]);
  s.close(); fs.rmSync(f); a.drop(); b.drop();
  assert.equal(b.found.length, 1);
  assert.equal(s.hits.length, 4, "không đọc tiếp sau 403");
  assert.match(b.out, /DỪNG vì trang từ chối/);
});

// Chữ thật của keypower.com (sources/keypower/101.md, 28/10/2026), rút gọn.
const own = "Product Details\nGENERATOR SET SPECIFICATIONS\nFrequency: 50Hz\nModel: KP-YC1125P\nPrime Power (kW/kVA): 900/1125\nStandby Power (kW/kVA): 1000/1250\nFuel cons 100%(L/H): 253.3\nEngine Model: YC6C1520-D31";
const other = "KP-YC22P 50Hz 17.6kW 22kVA YUCHAI engine YC4V35-D20 diesel generator\nFrequency: 50Hz\nModel: KP-YC22P\nPrime Power (kW/kVA): 17.6/22\nStandby Power (kW/kVA): 19.2/24\nFuel cons 100%(L/H): 6.5\nEngine Model: YC4V35-D20";

test("Related Products: chỉ lấy dòng thông số của máy của trang", () => {
  const t = crawl.tablesOf(`${own}\nRelated Products\n${other}\n`);
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].rows, own.split("\n").slice(2));
  // Tiêu đề đó đứng trên mọi dòng thông số (cột bên): không có gì để cắt, đọc như trước.
  assert.deepEqual(crawl.tablesOf(`Related Products\n${own}\n`)[0].rows, own.split("\n").slice(2));
});

test("tên bảng: <title> lặp hai lần \"X Manufacturer,X supplier\" thì lấy h1, còn lại giữ <title>", () => {
  const x = "KP-YC1125P 50Hz 900kW 1125kVA YUCHAI engine YC6C1520-D31 diesel generator";
  assert.equal(crawl.pageTitle(`<title>${x} Manufacturer,${x} supplier</title><h1 class="pro_main_title">\n ${x}</h1>`), x);
  assert.equal(crawl.pageTitle(`<title> CUMMINS Series suppliers,50Hz manufacturer</title><h1> CUMMINS Series</h1>`), "CUMMINS Series suppliers,50Hz manufacturer");
  assert.equal(crawl.pageTitle(`<title>A &amp; B</title><h1>C</h1>`), "A & B");
});
