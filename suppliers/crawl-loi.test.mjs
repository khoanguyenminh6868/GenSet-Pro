// node --test suppliers/crawl-loi.test.mjs — trình cào ghi lý do khi tải hỏng (run 48946209507: keypower 0 trang đọc sau
// 18 phút mà log không ghi gì): mã lỗi theo loại ở dòng kết quả, trang đầu không trả lời thì thử lại có giãn cách rồi dừng
// site sớm (không hỏi tiếp hàng trăm trang cũ), 401 / 403 / 429 không thử lại, 429 dừng site; sitemap bị cắt thì báo.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { failOf, tallyText, readSite, sitemapUrls, resultLine, isPageNo, isSheetNo } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const B = "http://x.test";
const netErr = (code) => Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error(code), { code }) });

test("failOf: HTTP xxx, hết giờ kết nối, DNS, TLS, từ chối / ngắt kết nối, hết giờ chờ trang (kể cả e.cause.code)", () => {
  assert.deepEqual(failOf(new Error("HTTP 403")), { kind: "http", status: 403, label: "HTTP 403" });
  assert.equal(failOf(new Error("HTTP 404")).status, 404);
  const cases = {
    UND_ERR_CONNECT_TIMEOUT: "hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT)", ETIMEDOUT: "hết giờ kết nối (ETIMEDOUT)",
    ENOTFOUND: "DNS (ENOTFOUND)", EAI_AGAIN: "DNS (EAI_AGAIN)", CERT_HAS_EXPIRED: "TLS (CERT_HAS_EXPIRED)",
    UNABLE_TO_VERIFY_LEAF_SIGNATURE: "TLS (UNABLE_TO_VERIFY_LEAF_SIGNATURE)", ERR_TLS_CERT_ALTNAME_INVALID: "TLS (ERR_TLS_CERT_ALTNAME_INVALID)",
    ECONNREFUSED: "từ chối kết nối (ECONNREFUSED)", ECONNRESET: "ngắt kết nối (ECONNRESET)", UND_ERR_SOCKET: "ngắt kết nối (UND_ERR_SOCKET)",
    UND_ERR_HEADERS_TIMEOUT: "hết giờ chờ trang (UND_ERR_HEADERS_TIMEOUT)", EHOSTUNREACH: "không tới được máy chủ (EHOSTUNREACH)",
  };
  for (const [code, label] of Object.entries(cases)) assert.deepEqual([failOf(netErr(code)).kind, failOf(netErr(code)).label], ["conn", label], code);
  // AbortSignal.timeout(25000) của get(): DOMException tên TimeoutError.
  assert.equal(failOf(new DOMException("The operation was aborted due to timeout", "TimeoutError")).label, "hết giờ chờ trang");
  assert.equal(failOf(new TypeError("fetch failed")).label, "lỗi mạng");
  assert.equal(failOf(new Error("not a page: application/zip")).kind, "other");
  assert.equal(tallyText(new Map([["HTTP 403", 2], ["DNS (ENOTFOUND)", 5], ["HTTP 500", 2]])), "5 × DNS (ENOTFOUND), 2 × HTTP 403, 2 × HTTP 500");
});

test("failOf trên lỗi thật của fetch: cổng đóng → từ chối kết nối (ECONNREFUSED)", async () => {
  const srv = http.createServer(); await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const port = srv.address().port; await new Promise((ok) => srv.close(ok));
  const e = await fetch(`http://127.0.0.1:${port}/`).then(() => null, (x) => x);
  assert.equal(failOf(e).label, "từ chối kết nối (ECONNREFUSED)");
});

// Site giả trong bộ nhớ: `fail(u, i)` trả lỗi cho lần hỏi thứ i của địa chỉ u (null = trang trả lời).
const fake = (fail, html = (u) => `<a href="/a-50kw-generator.html">a</a><a href="/b-60kw-generator.html">b</a>`) => {
  const got = [], times = new Map();
  const getPage = async (u) => { const i = times.get(u) || 0; times.set(u, i + 1); got.push(u); const e = fail(u, i); if (e) throw e; return { url: u, html: html(u) }; };
  return { got, getPage };
};
const old = Array.from({ length: 100 }, (_, i) => `${B}/old-${i}-generator.html`);

test("trang đầu không trả lời: thử lại theo `retry` rồi dừng site, không hỏi sitemap hay 100 trang cũ", async () => {
  const { got, getPage } = fake(() => netErr("UND_ERR_CONNECT_TIMEOUT"));
  let sitemap = 0;
  const r = await readSite({ site: B, starts: [B], extra: old, onPage: () => {}, getPage, readSitemap: async () => { sitemap++; return []; }, retry: [5, 10] });
  assert.deepEqual(got, [B, B, B], "trang đầu hỏi 3 lần (1 + 2 lần thử lại), không gì khác");
  assert.equal(sitemap, 0);
  assert.equal(r.fetched, 0);
  assert.match(r.ended, /trang đầu không trả lời \(hết giờ kết nối \(UND_ERR_CONNECT_TIMEOUT\), thử 3 lần mỗi trang\)/);
  assert.equal(tallyText(r.fails), "1 × hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT)");
  // Có giãn cách: lần thử lại sau một khoảng nghỉ.
  const t0 = Date.now();
  await readSite({ site: B, starts: [B], onPage: () => {}, getPage: fake(() => netErr("ECONNRESET")).getPage, readSitemap: async () => [], retry: [60, 60] });
  assert.ok(Date.now() - t0 >= 110, `nghỉ ${Date.now() - t0} ms`);
});

test("trang đầu trả lời ở lần thử lại: đọc tiếp bình thường; trang sau lỗi kết nối thì không thử lại", async () => {
  const { got, getPage } = fake((u, i) => (u === B && i === 0 ? netErr("ECONNRESET") : u.includes("/b-") ? netErr("ECONNRESET") : null));
  const r = await readSite({ site: B, starts: [B], onPage: () => {}, getPage, readSitemap: async () => [], retry: [1, 1] });
  assert.equal(r.ended, "");
  assert.equal(r.fetched, 2);
  assert.equal(got.filter((u) => u === B).length, 2, "trang đầu trả lời ở lần thứ hai");
  assert.equal(got.filter((u) => u.includes("/b-")).length, 1, "trang b hỏi một lần");
  // Chỉ đếm trang hỏng hẳn (trang đầu trả lời ở lần thử lại không tính).
  assert.equal(tallyText(r.fails), "1 × ngắt kết nối (ECONNRESET)");
});

test("401 / 403 không thử lại; 429 dừng site ngay; trang 404 không làm dừng", async () => {
  for (const code of [401, 403]) {
    const { got, getPage } = fake((u) => (u === B ? new Error(`HTTP ${code}`) : null));
    const r = await readSite({ site: B, starts: [B], extra: old.slice(0, 3), onPage: () => {}, getPage, readSitemap: async () => [], retry: [1, 1] });
    assert.equal(got.filter((u) => u === B).length, 1, `HTTP ${code} hỏi một lần`);
    assert.equal(tallyText(r.fails).startsWith(`1 × HTTP ${code}`), true);
  }
  const { got, getPage } = fake((u) => (u.includes("/a-") ? new Error("HTTP 429") : null));
  const r = await readSite({ site: B, starts: [B], extra: old, onPage: () => {}, getPage, readSitemap: async () => [], retry: [1, 1] });
  assert.match(r.ended, /HTTP 429/);
  assert.ok(got.length <= 3, `sau 429 còn hỏi: ${got}`);
  assert.ok(!got.some((u) => u.includes("/old-")));
  const nf = fake((u) => (u !== B ? new Error("HTTP 404") : null));
  const r2 = await readSite({ site: B, starts: [B], extra: old, onPage: () => {}, getPage: nf.getPage, readSitemap: async () => [], inARow: 5 });
  assert.equal(r2.ended, "", "404 là site có trả lời");
  assert.equal(r2.failed.length, 0, "404 không là trang lỗi (bảng cũ bỏ)");
});

test("`inARow` trang liền không trả lời / từ chối thì dừng site; trang trả lời ở giữa thì đếm lại", async () => {
  const links = Array.from({ length: 50 }, (_, i) => `<a href="/g${i}-generator.html">x</a>`).join("");
  const { got, getPage } = fake((u) => (u === B ? null : netErr("UND_ERR_CONNECT_TIMEOUT")), () => links);
  const r = await readSite({ site: B, starts: [B], extra: old, onPage: () => {}, getPage, readSitemap: async () => [], inARow: 5, retry: [1] });
  assert.equal(got.length, 1 + 5);
  assert.match(r.ended, /5 trang liền không trả lời \/ từ chối \(lần cuối hết giờ kết nối/);
  assert.equal(r.why, "site dừng sớm");
  assert.ok(r.left >= 45);
  const alt = fake((u) => (u === B || /g\d*[02468]-/.test(u) ? null : new Error("HTTP 403")), () => links);
  const r2 = await readSite({ site: B, starts: [B], onPage: () => {}, getPage: alt.getPage, readSitemap: async () => [], inARow: 3 });
  assert.equal(r2.ended, "");
});

test("sitemap bị cắt (5 tệp đầu của index, 5.000 địa chỉ) thì báo ở `cut`", async () => {
  const loc = (u) => `<url><loc>${u}</loc></url>`;
  const files = { [`${B}/sitemap.xml`]: `<sitemapindex>${Array.from({ length: 7 }, (_, i) => `<sitemap><loc>${B}/s${i}.xml</loc></sitemap>`).join("")}</sitemapindex>` };
  for (let i = 0; i < 7; i++) files[`${B}/s${i}.xml`] = Array.from({ length: 1100 }, (_, j) => loc(`${B}/m${i}-${j}-50kw-generator.html`)).join("");
  const urls = await sitemapUrls(B, "x.test", async (u) => files[u] || "");
  assert.equal(urls.length, 5000);
  assert.equal(urls.cut, "bỏ 2 tệp sitemap sau 5 tệp đầu, bỏ 500 địa chỉ sitemap sau 5000");
  const small = await sitemapUrls(B, "x.test", async (u) => (u.endsWith("sitemap.xml") ? loc(`${B}/a-50kw-generator.html`) : ""));
  assert.equal(small.cut, "");
  // readSite đưa `cut` ra kết quả.
  const r = await readSite({ site: B, starts: [B], max: 1, onPage: () => {}, getPage: fake(() => null).getPage, readSitemap: async () => Object.defineProperty(["x"].slice(1), "cut", { value: "bỏ 2 tệp sitemap sau 5 tệp đầu" }) });
  assert.equal(r.sitemapCut, "");
  const r2 = await readSite({ site: B, starts: [B], onPage: () => {}, getPage: fake(() => null).getPage, readSitemap: async () => Object.defineProperty([], "cut", { value: "bỏ 2 tệp sitemap sau 5 tệp đầu" }) });
  assert.equal(r2.sitemapCut, "bỏ 2 tệp sitemap sau 5 tệp đầu");
});

test("dòng kết quả: '<id>: N trang đọc' đứng đầu (workflow đọc), rồi mã lỗi, DỪNG, CÒN, sitemap", () => {
  const line = resultLine({ id: "keypower", fetched: 0, pages: 100, rows: 4428, carried: 100, fails: new Map([["hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT)", 1]]), ended: ["keypower.com: trang đầu không trả lời (hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), thử 3 lần)"], left: [], notes: [] });
  assert.equal(line, "keypower: 0 trang đọc, 100 trang có bảng, 4428 dòng, giữ 100 trang cũ chưa đọc lại, lỗi: 1 × hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), DỪNG keypower.com: trang đầu không trả lời (hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), thử 3 lần)");
  assert.equal(resultLine({ id: "x", fetched: 3, pages: 1, rows: 2 }), "x: 3 trang đọc, 1 trang có bảng, 2 dòng");
});

test("cào thật: site ngắt mọi kết nối → trang đầu hỏi 3 lần, không hỏi 100 trang cũ, bảng cũ giữ, dòng kết quả ghi lý do", async () => {
  const hits = [];
  const srv = http.createServer((q) => { hits.push(q.url); q.socket.destroy(); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const site = `http://127.0.0.1:${srv.address().port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crawl-loi-"));
  for (const d of ["cn", "specs", path.join("sources", "x")]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "crawl-specs.mjs"), path.join(dir, "crawl-specs.mjs"));
  fs.writeFileSync(path.join(dir, "cn", "x.json"), JSON.stringify({ id: "x", website: site, sources: [] }));
  const oldTables = Array.from({ length: 100 }, (_, i) => ({ n: 101 + i, url: `${site}/g${i}-generator.html`, title: `G${i}`, header: ["| Model | kVA"], rows: [`| G${i} | ${i + 10}`] }));
  fs.writeFileSync(path.join(dir, "specs", "x.json"), JSON.stringify(oldTables));
  for (const t of oldTables) fs.writeFileSync(path.join(dir, "sources", "x", `${t.n}.md`), `URL: ${t.url}\nAccessed: 2026-12-01\n\n| Model | kVA\n${t.rows[0]}\n`);
  const t0 = Date.now();
  const out = await new Promise((ok, no) => execFile(process.execPath, [path.join(dir, "crawl-specs.mjs"), "x"], { env: { ...process.env, CRAWL_RETRY_MS: "50,100" } }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so))));
  srv.close();
  assert.ok(Date.now() - t0 < 20000, "dừng sớm");
  assert.deepEqual(hits, ["/", "/", "/"], "chỉ trang đầu, 3 lần");
  assert.match(out, /^x: 0 trang đọc, 100 trang có bảng, 100 dòng, giữ 100 trang cũ chưa đọc lại, lỗi: 1 × ngắt kết nối \([A-Z_]+\), DỪNG 127\.0\.0\.1: trang đầu không trả lời/m);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "specs", "x.json"), "utf8")).map((t) => t.rows[0]), oldTables.map((t) => t.rows[0]));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("crawl-datasheets readSheets: lý do lỗi, trang đầu thử lại rồi dừng site, link theo urlKey, chốt link / giờ báo CÒN", async () => {
  const { readSheets, sheetLine } = await import("./crawl-datasheets.mjs");
  const pages = Array.from({ length: 50 }, (_, i) => `${B}/g${i}-generator.html`);
  // Site không trả lời: trang đầu hỏi 3 lần, 49 trang kia không hỏi.
  const asked = [];
  const r = await readSheets({ id: "x", pages, getPage: async (u) => { asked.push(u); throw netErr("UND_ERR_CONNECT_TIMEOUT"); }, getDoc: async () => { throw new Error("không tới đây"); }, retry: [1, 1] });
  assert.equal(asked.length, 3);
  assert.equal(r.pagesLeft, 49);
  assert.deepEqual(r.ended, ["x.test: trang đầu không trả lời (hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), thử 3 lần)"]);
  assert.equal(sheetLine({ id: "x", sheets: 0, rows: 0, ...r }), "x: 0 trang đọc, 0 link datasheet, 0 datasheet có thông số, 0 dòng, lỗi: 1 × hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), DỪNG x.test: trang đầu không trả lời (hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT), thử 3 lần), CÒN 0 link + 49 trang chưa đọc (site dừng sớm)");
  // Mỗi trang dẫn tới cùng một tờ viết 4 cách (http / https, www., "/" cuối) và một tờ riêng: tờ chung tải một lần.
  const html = (u) => { const i = u.match(/g(\d+)-/)[1]; return ["http://x.test/ds/a.pdf", "https://www.x.test/ds/a.pdf", "http://x.test/ds/a.pdf/", `http://x.test/ds/g${i}.pdf`].map((l) => `<a href="${l}">Datasheet</a>`).join(""); };
  const docs = [];
  const getDoc = async (u) => { docs.push(u); if (u.includes("g3.pdf")) throw new Error("HTTP 403"); return { url: u, pdf: true, text: "" }; };
  const r2 = await readSheets({ id: "x", pages: pages.slice(0, 5), getPage: async (u) => ({ html: html(u) }), getDoc });
  assert.equal(docs.length, 6, `tải: ${docs}`);
  assert.equal(tallyText(r2.fails), "1 × HTTP 403");
  assert.equal(r2.left, 0);
  // Chốt link: 3 link rồi dừng, các link còn lại (không đếm trùng) báo CÒN.
  const r3 = await readSheets({ id: "x", pages: pages.slice(0, 5), getPage: async (u) => ({ html: html(u) }), getDoc: async (u) => ({ url: u, pdf: true, text: "" }), guard: 3 });
  assert.equal(r3.tried, 3);
  assert.equal(r3.left + r3.pagesLeft, 3, `CÒN ${r3.left} link + ${r3.pagesLeft} trang`);
  assert.equal(r3.why, "chạm chốt 3 link");
  // Hết giờ.
  const r4 = await readSheets({ id: "x", pages, getPage: async (u) => ({ html: html(u) }), getDoc: async (u) => ({ url: u, pdf: true, text: "" }), deadline: Date.now() - 1 });
  assert.equal(r4.pagesLeft, 50);
  assert.equal(r4.why, "hết giờ");
});

test("web/catalog.js có cùng dải isPageNo / isSheetNo với crawl-specs.mjs trên mọi số 0–40.000", async () => {
  await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
  const C = globalThis.GenbidCatalog;
  for (let n = 0; n <= 40000; n++) {
    assert.equal(C.isPageNo(n), isPageNo(n), `trang ${n}`);
    assert.equal(C.isSheetNo(n), isSheetNo(n), `tờ ${n}`);
  }
});
