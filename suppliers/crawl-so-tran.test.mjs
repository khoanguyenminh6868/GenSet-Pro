// node --test suppliers/crawl-so-tran.test.mjs — trình cào không giới hạn trang (Khoa 12/12/2026): số nguồn tràn sang
// 10001+ (trang) / 20001+ (tờ) mà không đụng dải của công cụ khác (1001+ tờ hãng, 2001+ Tìm NCC, 3001+ BĐK…), và các chốt
// chống lặp của hàng đợi / sitemap / readSite (một địa chỉ đọc một lần, bộ lọc vô tận dừng ở QUERY_GUARD, site dừng ở PAGE_GUARD).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as crawl from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const { pageNo, sheetNo, isPageNo, isSheetNo, nextPageNo, nextSheetNo, fileNo, crawlQueue, readSite, sitemapUrls } = crawl;

test("dải số: trang 101–999 rồi 10001–19999, tờ 1001–1999 rồi 20001–29999, không chạm dải nào khác", () => {
  assert.deepEqual([0, 1, 898, 899, 900, 899 + 9998].map(pageNo), [101, 102, 999, 10001, 10002, 19999]);
  assert.deepEqual([0, 998, 999, 1000, 999 + 9998].map(sheetNo), [1001, 1999, 20001, 20002, 29999]);
  assert.equal(nextPageNo(999), 10001);
  assert.equal(nextSheetNo(1999), 20001);
  // nextPageNo / nextSheetNo đi đúng dãy của pageNo / sheetNo.
  for (let i = 0, n = 101; i < 899 + 9999; i++, n = i < 899 + 9999 ? nextPageNo(n) : n) { assert.equal(n, pageNo(i)); assert.ok(isPageNo(n), `trang ${n}`); }
  for (let i = 0, m = 1001; i < 999 + 9999; i++, m = i < 999 + 9999 ? nextSheetNo(m) : m) { assert.equal(m, sheetNo(i)); assert.ok(isSheetNo(m), `tờ ${m}`); }
  // Hết dải (19999 / 29999): ném lỗi rõ, không ra 20000 (trùng dải tờ) hay 30000 (soát #1478 N6).
  for (const f of [() => nextPageNo(19999), () => pageNo(899 + 9999)]) assert.throws(f, /hết dải số trang cào/);
  for (const f of [() => nextSheetNo(29999), () => sheetNo(999 + 9999)]) assert.throws(f, /hết dải số tờ/);
  // Mỗi số thuộc nhiều nhất một trong hai dải; mọi số của công cụ khác (1–100, 1000, 2000–9999, 30000+) không thuộc dải nào.
  for (let n = 0; n <= 40000; n++) {
    assert.ok(!(isPageNo(n) && isSheetNo(n)), `${n} ở cả hai dải`);
    const other = n <= 100 || n === 1000 || (n >= 2000 && n <= 10000) || n === 20000 || n >= 30000;
    if (other) assert.ok(!isPageNo(n) && !isSheetNo(n), `${n} là số của công cụ khác`);
  }
  for (const n of [1001, 1500, 1999, 20001]) assert.ok(!isPageNo(n), `tờ ${n} không là trang`);
  for (const n of [101, 999, 10001, 19999]) assert.ok(!isSheetNo(n), `trang ${n} không là tờ`);
  assert.deepEqual(["101.md", "10001.md", "20001.md", "1001.md", "x.md", "101.md.bak", "0101.md"].map(fileNo), [101, 10001, 20001, 1001, null, null, 101]);
});

// Một site giả: `n` trang máy có bảng; trang chủ chỉ là khung. Trả { site, hits, close }.
const serve = async (pages) => {
  const hits = [];
  const srv = http.createServer((q, r) => { hits.push(q.url); const b = pages[q.url.split("?")[0] === "/" ? q.url : q.url]; r.writeHead(b == null ? 404 : 200, { "content-type": "text/html" }); r.end(b || ""); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  srv.unref();
  return { site: `http://127.0.0.1:${srv.address().port}`, hits, close: () => srv.close() };
};
const sheet = (i) => `<title>G${i}</title><div>Model: G${i}</div><div>Prime Power (kW/kVA): ${i}/${i * 1.25}</div><div>Standby Power (kW/kVA): ${i * 1.1}/${i * 1.375}</div><div>Frequency: 50Hz</div><div>Fuel cons 100%(L/H): 7.1</div>`;

test("hơn 899 trang có bảng: tệp 101–999 rồi 10001+, tờ 1001+ / Tìm NCC 2001+ / BĐK 3001+ / OCR 4001+ còn nguyên", async () => {
  const N = 905, pages = { "/": "<p>home</p>" };
  for (let i = 1; i <= N; i++) pages[`/g${i}-generator.html`] = sheet(i);
  const s = await serve(pages);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crawl-tran-"));
  fs.mkdirSync(path.join(dir, "cn")); fs.mkdirSync(path.join(dir, "specs")); fs.mkdirSync(path.join(dir, "sources", "x"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "crawl-specs.mjs"), path.join(dir, "crawl-specs.mjs"));
  fs.writeFileSync(path.join(dir, "cn", "x.json"), JSON.stringify({ id: "x", website: s.site, sources: [] }));
  const keep = ["5", "1001", "1999", "20001", "2001", "3001", "4001", "5001"];
  for (const n of keep) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), `URL: x\nAccessed: 2026-10-28\n\nkeep ${n}\n`);
  // Trang cũ của lượt trước ở cả hai dải: lượt mới đánh số lại, tệp cũ không còn số nào dùng thì bị xoá.
  for (const n of ["950", "10050"]) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), "URL: old\n");
  const list = path.join(dir, "urls.txt");
  fs.writeFileSync(list, Array.from({ length: N }, (_, i) => `${s.site}/g${i + 1}-generator.html`).join("\n") + "\n");
  await new Promise((ok, no) => execFile(process.execPath, [path.join(dir, "crawl-specs.mjs"), "x", "--urls", list], { maxBuffer: 1 << 24 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so))));
  s.close();
  const found = JSON.parse(fs.readFileSync(path.join(dir, "specs", "x.json"), "utf8"));
  const ns = [...new Set(found.map((t) => t.n))];
  assert.equal(ns.length, N);
  assert.deepEqual(ns.slice(0, 2), [101, 102]);
  assert.deepEqual(ns.slice(897), [998, 999, 10001, 10002, 10003, 10004, 10005, 10006]);
  const files = fs.readdirSync(path.join(dir, "sources", "x")).map(fileNo).filter((n) => n != null).sort((a, b) => a - b);
  for (const n of keep) assert.ok(files.includes(Number(n)), `${n}.md phải còn`);
  assert.ok(!files.includes(950) || ns.includes(950));
  assert.ok(!files.includes(10050) || ns.includes(10050));
  assert.equal(files.filter(isPageNo).length, N, "mỗi trang có bảng một tệp, không tệp trang thừa");
  assert.match(fs.readFileSync(path.join(dir, "sources", "x", "10006.md"), "utf8"), /^URL: .*\/g905-generator\.html/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("merge-specs: nguồn trang 10001+ và tờ 20001+ vào hồ sơ như 101+ / 1001+; nguồn 2001+ / 3001+ và bảng của chúng giữ", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merge-tran-"));
  for (const d of ["cn", "specs", "datasheets", path.join("sources", "x")]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  for (const f of ["crawl-specs.mjs", "merge-specs.mjs", "specs-hold.json"]) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  const tbl = (n, model) => ({ n, url: `https://x.test/${n}`, title: `T${n}`, header: ["| Model | kVA"], rows: [`| ${model} | 100`] });
  fs.writeFileSync(path.join(dir, "specs", "x.json"), JSON.stringify([tbl(101, "A"), tbl(10001, "B")]));
  fs.writeFileSync(path.join(dir, "datasheets", "x.json"), JSON.stringify([tbl(1001, "C"), tbl(20001, "D")]));
  for (const n of [101, 10001, 1001, 20001, 2001, 3001]) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), `URL: https://x.test/${n}\nAccessed: 2026-12-12\n\n| Model | kVA\n`);
  // Tệp trang cũ không bảng nào dùng (lượt cào trước): xoá, ở cả hai dải trang; tệp tờ / 2001+ / 3001+ không đụng.
  for (const n of [102, 10002]) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), "URL: old\n");
  const old = new Date(Date.now() - 3600e3);
  for (const n of [102, 10002]) fs.utimesSync(path.join(dir, "sources", "x", `${n}.md`), old, old);
  const src = (n, extra = {}) => ({ n, url: `https://x.test/${n}`, accessedAt: "2026-12-01", tier: "A", quote: ["q"], file: `sources/x/${n}.md`, ...extra });
  fs.writeFileSync(path.join(dir, "cn", "x.json"), JSON.stringify({ id: "x", sources: [src(1), src(10002), src(2001), src(3001)], specTables: [{ n: 2001, title: "Tìm NCC", header: [], rows: ["| E | 1"] }, { n: 3001, title: "BĐK", header: [], rows: ["| F | 2"] }, { n: 10002, title: "cũ", header: [], rows: ["| G | 3"] }] }));
  await new Promise((ok, no) => execFile(process.execPath, [path.join(dir, "merge-specs.mjs"), "x"], (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so))));
  const rec = JSON.parse(fs.readFileSync(path.join(dir, "cn", "x.json"), "utf8"));
  assert.deepEqual(rec.sources.map((s) => s.n).sort((a, b) => a - b), [1, 101, 1001, 2001, 3001, 10001, 20001]);
  assert.deepEqual(rec.specTables.map((t) => t.n), [101, 10001, 1001, 20001, 2001, 3001], "bảng 10002 cũ (dải trang) bị thay; 2001 / 3001 giữ");
  const left = fs.readdirSync(path.join(dir, "sources", "x")).map(fileNo).sort((a, b) => a - b);
  assert.deepEqual(left, [101, 1001, 2001, 3001, 10001, 20001]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("crawlQueue: một địa chỉ ra một lần dù thấy nhiều lần, có / không '/' cuối, có dấu #0kva, ở trang lẫn sitemap", () => {
  const q = crawlQueue(), B = "http://x.test";
  q.add(`${B}/a-generator.html`, null); // sitemap trước
  q.add(`${B}/a-generator.html`, `${B}/`, true); // rồi trang: nâng hạng, không thêm bản thứ hai
  q.add(`${B}/a-generator.html/`, `${B}/p1`);
  q.add(`${B}/a-generator.html#0kva`, `${B}/p2`);
  q.add(`${B}/b-30kw-generator.html`, `${B}/p1`);
  q.add(`${B}/b-30kw-generator.html`, null);
  assert.equal(q.left(), 2);
  const out = []; for (let u; (u = q.next()); ) out.push(u);
  assert.deepEqual(out.sort(), [`${B}/a-generator.html`, `${B}/b-30kw-generator.html`]);
  // Đã ra rồi thì thêm lại (trang khác dẫn tới, sitemap) không vào hàng nữa; skip() (đã đọc qua đường khác) cũng vậy.
  q.add(`${B}/a-generator.html`, `${B}/p9`); q.add(`${B}/b-30kw-generator.html/`, null);
  q.add(`${B}/c-generator.html`, `${B}/p1`); q.skip(`${B}/c-generator.html/`); q.add(`${B}/c-generator.html`, `${B}/p2`);
  assert.equal(q.left(), 0);
  assert.equal(q.next(), null);
});

test("sitemapUrls: địa chỉ lặp trong một tệp, giữa các tệp của sitemap index và &amp; chỉ một lần; host khác bị bỏ", async () => {
  const B = "http://x.test", loc = (u) => `<url><loc>${u}</loc></url>`;
  const files = {
    [`${B}/sitemap.xml`]: `<sitemapindex><sitemap><loc>${B}/product-sitemap.xml</loc></sitemap><sitemap><loc>${B}/page-sitemap.xml</loc></sitemap><sitemap><loc>http://other.test/s.xml</loc></sitemap></sitemapindex>`,
    [`${B}/product-sitemap.xml`]: [loc(`${B}/p-50kw-generator.html`), loc(`${B}/p-50kw-generator.html`), loc(`${B}/q-30kw-generator.html?a=1&amp;b=2`), loc(`http://other.test/z-50kw-generator.html`)].join(""),
    [`${B}/page-sitemap.xml`]: [loc(`${B}/p-50kw-generator.html`), loc(`<![CDATA[${B}/r-60kw-generator.html]]>`), loc(`${B}/about-us`)].join(""),
  };
  const read = async (u) => { if (!(u in files)) throw new Error("404"); return files[u]; };
  const urls = await sitemapUrls(B, "x.test", read);
  assert.deepEqual(urls.sort(), [`${B}/p-50kw-generator.html`, `${B}/q-30kw-generator.html?a=1&b=2`, `${B}/r-60kw-generator.html`]);
});

// readSite trên site giả trong bộ nhớ (không mạng): mọi trang dẫn tới mọi trang khác theo nhiều cách viết.
const fakeSite = (pages) => {
  const got = [];
  const getPage = async (u) => { got.push(u); const p = new URL(u).pathname + new URL(u).search; if (!(p in pages)) throw new Error("HTTP 404"); return { url: u, html: pages[p] }; };
  return { got, getPage };
};

test("readSite: trang nào cũng chỉ mở một lần dù mọi trang dẫn lại nhau (có / không '/', www., tuyệt đối / tương đối)", async () => {
  const B = "http://x.test", paths = Array.from({ length: 12 }, (_, i) => `/m${i}-generator.html`);
  const links = paths.flatMap((p) => [`<a href="${p}">x</a>`, `<a href="${p}/">x</a>`, `<a href="${B}${p}">x</a>`, `<a href="http://www.x.test${p}">x</a>`, `<a href="${p}#spec">x</a>`]).join("");
  const pages = Object.fromEntries(["/", ...paths].map((p) => [p, links]));
  const { got, getPage } = fakeSite(pages);
  const r = await readSite({ site: B, starts: [B], onPage: () => {}, getPage, readSitemap: async () => paths.map((p) => B + p) });
  const norm = got.map((u) => new URL(u).pathname.replace(/\/$/, "") || "/");
  assert.equal(new Set(norm).size, norm.length, `mở lặp: ${norm.filter((x, i) => norm.indexOf(x) !== i)}`);
  assert.equal(norm.length, 13);
  assert.equal(r.left, 0);
});

test("readSite: một địa chỉ có bộ lọc / phân trang vô tận dừng ở QUERY_GUARD (300) lần, phần còn lại báo là CÒN", async () => {
  const B = "http://x.test";
  // Trang danh sách ?page=N luôn dẫn tới ?page=N+1 và N+2: không bao giờ hết.
  const getPage = async (u) => { const p = Number(new URL(u).searchParams.get("page") || 0); return { url: u, html: `<a href="/products-list?page=${p + 1}">next</a><a href="/products-list?page=${p + 2}">more</a>` }; };
  const got = [];
  const r = await readSite({ site: B, starts: [B], onPage: (pg) => got.push(pg.url), getPage, readSitemap: async () => [] });
  assert.equal(got.filter((u) => u.includes("?page=")).length, 300);
  assert.ok(r.left > 0);
  assert.match(r.why, /hơn 300 bộ lọc/);
});

test("readSite: PAGE_GUARD (CRAWL_PAGE_GUARD) chặn site sinh trang mới mãi; --max nhỏ hơn thì theo --max", async () => {
  process.env.CRAWL_PAGE_GUARD = "40";
  const fresh = await import(`${pathToFileURL(path.join(ROOT, "crawl-specs.mjs")).href}?guard=40`);
  delete process.env.CRAWL_PAGE_GUARD;
  const B = "http://x.test";
  // Mỗi trang dẫn tới hai trang mới (đường dẫn khác nhau, không bộ lọc): QUERY_GUARD không giúp được.
  const getPage = async (u) => { const n = Number((new URL(u).pathname.match(/(\d+)/) || [0, 0])[1]); return { url: u, html: `<a href="/g${2 * n + 1}-generator.html">a</a><a href="/g${2 * n + 2}-generator.html">b</a>` }; };
  const a = await fresh.readSite({ site: B, starts: [B], onPage: () => {}, getPage, readSitemap: async () => [] });
  assert.equal(a.fetched, 40);
  assert.ok(a.left > 0);
  assert.match(a.why, /chạm chốt 40 trang/);
  const b = await fresh.readSite({ site: B, starts: [B], max: 10, onPage: () => {}, getPage, readSitemap: async () => [] });
  assert.equal(b.fetched, 10);
  // Chốt mặc định (không đặt biến) là 5.000 trang: bản đã nạp ở đầu tệp không bị đổi.
  const c = await readSite({ site: B, starts: [B], max: 25, onPage: () => {}, getPage, readSitemap: async () => [] });
  assert.equal(c.fetched, 25);
});

test("readSite: site mà hầu hết địa chỉ lỗi dừng ở 4 × chốt địa chỉ đã hỏi, không hỏi mãi", async () => {
  const B = "http://x.test";
  let asked = 0;
  const getPage = async (u) => { asked++; if (u !== B) throw new Error("HTTP 500"); return { url: u, html: Array.from({ length: 200 }, (_, i) => `<a href="/g${i}-generator.html">x</a>`).join("") }; };
  const r = await readSite({ site: B, starts: [B], max: 20, onPage: () => {}, getPage, readSitemap: async () => [] });
  assert.equal(r.fetched, 1);
  assert.ok(asked <= 80, `đã hỏi ${asked}`);
  assert.equal(r.failed.length, asked - 1);
});
