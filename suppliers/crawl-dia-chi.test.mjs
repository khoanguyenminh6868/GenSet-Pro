// node --test suppliers/crawl-dia-chi.test.mjs — trình cào hỏi đúng địa chỉ như trang viết ("/" cuối giữ; starlightgenset.com
// trả 404 cho "/300z1000" mà "/300z1000/" là trang, run 49005018849), `<base>` chỉ lấy thẻ thật trong <head> cùng host
// (soát #1532 M1), `datasheetLinks` nối theo <base> (soát #1532 M2).
import test from "node:test";
import assert from "node:assert/strict";
import { baseOf, linksOf, readSite, urlKey, askUrl } from "./crawl-specs.mjs";

const S = "https://www.starlightgenset.com";

test("askUrl giữ '/' cuối, chỉ bỏ dấu #0kva; urlKey vẫn coi hai cách viết là một trang", () => {
  assert.equal(askUrl(`${S}/300z1000/`), `${S}/300z1000/`);
  assert.equal(askUrl(`${S}/300z1000/#0kva`), `${S}/300z1000/`);
  assert.equal(askUrl(`${S}/a.html`), `${S}/a.html`);
  assert.equal(urlKey(`${S}/300z1000/`), urlKey(`${S}/300z1000`));
});

test("readSite hỏi '/300z1000/' đúng như link (không '/300z1000'), không đọc hai lần khi site viết cả hai kiểu", async () => {
  const got = [];
  const getPage = async (u) => {
    got.push(u);
    if (!u.endsWith("/") && !/\.html$/.test(u)) throw new Error("HTTP 404");
    if (u === `${S}/`) return { url: u, html: `<a href="/300z1000/">300-1000kVA</a><a href="/1000z4000/">1000-4000kVA</a><a href="/300z1000">300-1000kVA</a>` };
    return { url: u, html: `<a href="/1000z4000/29.html">1000kVA generator</a>` };
  };
  const pages = [];
  const r = await readSite({ site: `${S}/`, starts: [`${S}/`], onPage: (p) => pages.push(p.url), getPage, readSitemap: async () => [], retry: [] });
  assert.deepEqual(got.sort(), [`${S}/`, `${S}/1000z4000/`, `${S}/1000z4000/29.html`, `${S}/300z1000/`].sort());
  assert.equal(r.fails.size, 0, "không 404");
  assert.ok(pages.includes(`${S}/1000z4000/29.html`));
});

test("trang bắt đầu / trang cũ có '/' cuối được hỏi đúng như đã lưu", async () => {
  const got = [];
  const getPage = async (u) => { got.push(u); if (!u.endsWith("/") && !/\.html$/.test(u)) throw new Error("HTTP 404"); return { url: u, html: "" }; };
  const r = await readSite({ site: `${S}/`, starts: [`${S}/aboutus/`], extra: [`${S}/8z100/`], onPage: () => {}, getPage, readSitemap: async () => [], retry: [] });
  assert.ok(got.includes(`${S}/aboutus/`) && got.includes(`${S}/8z100/`), got.join(" "));
  assert.equal(r.failed.length, 0);
});

test("404 thì hỏi thêm đúng MỘT lần cách viết '/' kia (soát #1540 N1); cả hai 404 mới là đã gỡ", async () => {
  const { otherSlash } = await import("./crawl-specs.mjs");
  assert.equal(otherSlash(`${S}/x`), `${S}/x/`);
  assert.equal(otherSlash(`${S}/x/`), `${S}/x`);
  assert.equal(otherSlash(`${S}/x/?a=1`), `${S}/x?a=1`);
  assert.equal(otherSlash(`${S}/`), null);
  // Site chỉ chịu "/x" (không "/"), link viết "/x/": đọc được qua cách viết kia, không phải lỗi.
  const got = [], pages = [];
  const strictNo = async (u) => { got.push(u); if (/\/p-\d+kw\/$/.test(u)) throw new Error("HTTP 404"); return { url: u, html: "" }; };
  const r = await readSite({ site: `${S}/`, starts: [`${S}/p-50kw/`], extra: [`${S}/p-60kw/`], onPage: (p) => pages.push(p.url), getPage: strictNo, readSitemap: async () => [], retry: [] });
  assert.deepEqual(pages.sort(), [`${S}/p-50kw`, `${S}/p-60kw`]);
  assert.equal(r.fails.size, 0);
  assert.equal(got.filter((u) => /p-50kw/.test(u)).length, 2, "đúng một lần hỏi thêm");
  // Cả hai cách viết 404: đã gỡ (không vào failed, bảng cũ không giữ), đúng 2 lần hỏi.
  const got2 = [];
  const r2 = await readSite({ site: `${S}/`, starts: [`${S}/`], extra: [`${S}/gone-100kw/`], onPage: () => {}, getPage: async (u) => { got2.push(u); if (/gone/.test(u)) throw new Error("HTTP 404"); return { url: u, html: "" }; }, readSitemap: async () => [], retry: [] });
  assert.deepEqual(got2.filter((u) => /gone/.test(u)), [`${S}/gone-100kw/`, `${S}/gone-100kw`]);
  assert.deepEqual(r2.failed, []);
  assert.equal(r2.fails.get("HTTP 404"), 1, "đếm một trang 404, không hai");
  // Cách viết kia lỗi khác (500): là lỗi, trang cũ giữ bảng.
  const r3 = await readSite({ site: `${S}/`, starts: [`${S}/`], extra: [`${S}/odd-100kw/`], onPage: () => {}, getPage: async (u) => { if (/odd-100kw\/$/.test(u)) throw new Error("HTTP 404"); if (/odd/.test(u)) throw new Error("HTTP 500"); return { url: u, html: "" }; }, readSitemap: async () => [], retry: [] });
  assert.deepEqual(r3.failed, [`${S}/odd-100kw/`]);
  assert.equal(r3.fails.get("HTTP 500"), 1);
});

test("baseOf (M1): bỏ <base> trong chú thích / script, chỉ lấy trong <head>, bỏ base khác host; base thật vẫn nhận", () => {
  const P = "https://www.x.test/products/a.html";
  assert.equal(baseOf(`<head><!-- <base href="http://dev.local/"> --></head><a href="b.html">b</a>`, P), P);
  // Soát #1540 N2: chú thích chứa <base> CÙNG host cũng bỏ (chốt host khác không đỡ ca này).
  assert.equal(baseOf(`<head><!-- <base href="https://www.x.test/zz/"> --></head>`, P), P);
  assert.equal(baseOf(`<head><!-- cũ --><base href="https://www.x.test/zz/"><!-- <base href="https://www.x.test/yy/"> --></head>`, P), "https://www.x.test/zz/");
  assert.equal(baseOf(`<head><script>document.write('<base href="https://www.x.test/zz/">')</script></head>`, P), P);
  assert.equal(baseOf(`<head><base href="http://staging.other.com/"></head>`, P), P);
  assert.equal(baseOf(`<head><title>t</title></head><body><base href="/wrong/"></body>`, P), P, "ngoài <head> thì bỏ");
  assert.equal(baseOf(`<head><base href="javascript:void(0)"></head>`, P), P);
  assert.equal(baseOf(`<head><!-- x --><base href="https://x.test/"></head>`, P), "https://x.test/", "www / không www cùng host");
  assert.equal(baseOf(`<html><head><base href="/en/"><header>h</header></head>`, P), "https://www.x.test/en/");
  assert.equal(baseOf(`<base href="https://www.x.test/root/"><a href="c">c</a>`, P), "https://www.x.test/root/", "không có <head>: cả trang");
  // Ca dựng của bản soát: trước sửa linksOf ra [] (mọi link sai host).
  assert.deepEqual(linksOf(`<head><!-- <base href="http://dev.local/"> --></head><a href="b-50kw-generator.html">b</a>`, P, "x.test"), ["https://www.x.test/products/b-50kw-generator.html"]);
  assert.deepEqual(linksOf(`<head><base href="http://staging.other.com/"></head><a href="b-50kw-generator.html">b</a>`, P, "x.test"), ["https://www.x.test/products/b-50kw-generator.html"]);
});

test("datasheetLinks (M2): PDF tương đối nối theo <base href> (powerpack yuklenen/pdf/…)", async () => {
  process.argv = process.argv.slice(0, 2); // crawl-datasheets đọc argv khi nạp
  const { datasheetLinks } = await import("./crawl-datasheets.mjs");
  const P = "https://www.powerpackgenerator.com";
  const html = `<head><base href="${P}/" /></head><a href="yuklenen/pdf/urunler/1742026834/1786578931pg20-b.pdf">PDF</a>`;
  assert.deepEqual(datasheetLinks(html, `${P}/products/diesel-generators.html`, "powerpackgenerator.com").map((l) => l.url), [`${P}/yuklenen/pdf/urunler/1742026834/1786578931pg20-b.pdf`]);
  // Không <base>: theo địa chỉ trang như cũ.
  assert.deepEqual(datasheetLinks(`<a href="x.pdf">PDF</a>`, `${P}/products/a.html`, "powerpackgenerator.com").map((l) => l.url), [`${P}/products/x.pdf`]);
});
