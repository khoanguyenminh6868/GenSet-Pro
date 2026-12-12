// node --test suppliers/crawl-vong-link.test.mjs — trình cào: link tương đối theo <base href> và chặn địa chỉ lặp đoạn
// (powerpack: lượt 12/12/2026 đọc 4.030 trang /products/products/… "Tüm Ürünler", 0 bảng), chuyển hướng sang host khác là
// lỗi (pingchang: mọi trang sang trang "dừng hosting" của Aliyun), chuyển hướng về trang khác cùng host được báo "trang
// đã gỡ, chuyển về <url>" và chữ trang mới không ghi vào địa chỉ cũ (ettes n106–118, elitech n163).
import test from "node:test";
import assert from "node:assert/strict";
import { baseOf, repeats, loopLink, linksOf, readSite, resultLine, movedText } from "./crawl-specs.mjs";

const P = "https://www.powerpackgenerator.com";
const H = "powerpackgenerator.com";

test("baseOf: <base href> tuyệt đối / tương đối / trống; không có thì là địa chỉ trang", () => {
  assert.equal(baseOf(`<head><base href="${P}/" /></head>`, `${P}/products/diesel-generators.html`), `${P}/`);
  assert.equal(baseOf(`<base href='/en/'>`, `${P}/products/a.html`), `${P}/en/`);
  assert.equal(baseOf(`<BASE HREF=/x/y/>`, `${P}/a.html`), `${P}/x/y/`);
  assert.equal(baseOf(`<base target="_blank">`, `${P}/products/a.html`), `${P}/products/a.html`);
  assert.equal(baseOf(`<p>no base</p>`, `${P}/products/a.html`), `${P}/products/a.html`);
  assert.equal(baseOf(`<base href="">`, `${P}/products/a.html`), `${P}/products/a.html`);
  assert.equal(baseOf(`<base href="http://[bad">`, `${P}/products/a.html`), `${P}/products/a.html`);
});

test("repeats: số lần một đoạn (hay dãy đoạn) đứng liền sau chính nó", () => {
  assert.equal(repeats("/products/products/x.html"), 1);
  assert.equal(repeats("/products/products/products/x.html"), 2);
  assert.equal(repeats("/a/b/a/b/x"), 1);
  assert.equal(repeats("/products/product/x.html"), 0);
  assert.equal(repeats("/products/x/products/y.html"), 0);
  assert.equal(repeats("/"), 0);
});

test("linksOf trang powerpack có <base href>: link tương đối về gốc site, không ra /products/products/…", () => {
  const html = `<head><base href="${P}/" /></head>
    <a href="products/diesel-generators.html">Diesel Generators</a>
    <a href="../baudouin-diesel-generator-pg50-b.html">PG50-B</a>
    <a href="${P}/baudouin-diesel-generator-pg20-b.html">PG20-B</a>`;
  const got = linksOf(html, `${P}/products/diesel-generators.html`, H);
  assert.deepEqual(got.sort(), [`${P}/baudouin-diesel-generator-pg20-b.html`, `${P}/baudouin-diesel-generator-pg50-b.html`, `${P}/products/diesel-generators.html`]);
  assert.ok(!got.some((u) => /products\/products/.test(u)));
});

test("không có <base>: link tương đối sinh đoạn lặp bị chặn; trang thật có đoạn trùng tên KHÔNG bị chặn nhầm", () => {
  const page = `${P}/products/diesel-generators.html`;
  const html = `<a href="products/voltage-stabilizers.html">Stabilizers generator</a>
    <a href="pg30-generator.html">PG30 generator</a>
    <a href="/products/products/real-generator.html">real (đường dẫn đầy đủ)</a>
    <a href="${P}/products/products/abs-generator.html">abs</a>
    <a href="a/a/listed-generator.html">site tự ghi lặp trong link</a>`;
  const got = linksOf(html, page, H);
  assert.ok(!got.includes(`${P}/products/products/voltage-stabilizers.html`), "nối sai thư mục → lặp đoạn → chặn");
  for (const u of [`${P}/products/pg30-generator.html`, `${P}/products/products/real-generator.html`, `${P}/products/products/abs-generator.html`, `${P}/products/a/a/listed-generator.html`])
    assert.ok(got.includes(u), u);
  // Trang mà chính địa chỉ đã có đoạn lặp (site ghi thật): link tương đối cùng thư mục vẫn đọc; lặp thêm một tầng thì chặn.
  const deep = linksOf(`<a href="y-generator.html">y</a><a href="products/z-generator.html">z</a>`, `${P}/products/products/x.html`, H);
  assert.deepEqual(deep, [`${P}/products/products/y-generator.html`]);
  // Đoạn trùng tên không liền nhau / tên gần giống: không phải vòng.
  const near = linksOf(`<a href="product/a-generator.html">a</a><a href="en/products/b-generator.html">b</a>`, `${P}/products/list.html`, H);
  assert.deepEqual(near.sort(), [`${P}/products/en/products/b-generator.html`, `${P}/products/product/a-generator.html`]);
  assert.equal(loopLink("products/x.html", `${P}/products/products/x.html`, page), true);
  assert.equal(loopLink("/products/products/x.html", `${P}/products/products/x.html`, page), false);
  assert.equal(loopLink("//www.powerpackgenerator.com/products/products/x.html", `${P}/products/products/x.html`, page), false);
});

// Site giả kiểu powerpack: mọi đường dẫn đều trả 200; trang ngoài gốc là trang "Tüm Ürünler" không bảng, link tương đối.
const powerpackLike = (withBase) => {
  const got = [];
  const machines = ["pg20-b", "pg50-b", "pg1000-b"];
  const getPage = async (u) => {
    got.push(u);
    const p = new URL(u).pathname, base = withBase ? `<base href="${P}/">` : "";
    const nav = `<a href="products/diesel-generators.html">Diesel Generators</a><a href="products/voltage-stabilizers.html">Voltage Stabilizers power</a>`;
    if (p === "/products/diesel-generators.html") return { url: u, html: base + nav + machines.map((m) => `<a href="../baudouin-diesel-generator-${m}.html">${m}</a>`).join("") };
    const m = p.match(/^\/baudouin-diesel-generator-(pg\d+-b)\.html$/);
    if (m) return { url: u, html: base + nav + `<table><tr><td>Prime kVA</td></tr><tr><td>${m[1]}</td></tr></table>` };
    return { url: u, html: base + nav + machines.map((x) => `<a href="products/baudouin-diesel-generator-${x}.html">${x}</a>`).join("") + "Tüm Ürünler" };
  };
  return { got, getPage };
};

test("readSite trên site kiểu powerpack (có <base>): đọc đủ trang máy gốc, không vào /products/products/", async () => {
  const { got, getPage } = powerpackLike(true);
  const pages = [];
  const r = await readSite({ site: `${P}/`, starts: [`${P}/products/diesel-generators.html`, `${P}/`], onPage: (p) => pages.push(p.url), getPage, readSitemap: async () => [], retry: [] });
  assert.ok(!got.some((u) => /products\/products/.test(u)), got.join("\n"));
  for (const m of ["pg20-b", "pg50-b", "pg1000-b"]) assert.ok(pages.includes(`${P}/baudouin-diesel-generator-${m}.html`), m);
  // 2 trang bắt đầu, 3 trang máy, trang ổn áp, 3 địa chỉ /products/baudouin-… của trang "Tüm Ürünler": 9, hết link.
  assert.equal(r.fetched, 9, got.join("\n"));
  assert.equal(r.left, 0);
});

test("readSite trên site kiểu powerpack KHÔNG có <base>: chốt lặp đoạn chặn vòng, không đọc hàng nghìn trang", async () => {
  const { got, getPage } = powerpackLike(false);
  const r = await readSite({ site: `${P}/`, starts: [`${P}/products/diesel-generators.html`], onPage: () => {}, getPage, readSitemap: async () => [], retry: [] });
  assert.ok(!got.some((u) => /products\/products/.test(u)), got.join("\n"));
  assert.ok(r.fetched < 20, `đọc ${r.fetched} trang`);
});

test("chuyển hướng sang host khác (pingchang → Aliyun): lỗi, không đọc chữ, không theo link, giữ bảng cũ (failed), dừng site", async () => {
  const S = "http://pcjx8.com", A = "https://wanwang.aliyun.com/hosting/manual_stop/";
  const got = [], pages = [];
  const getPage = async (u) => { got.push(u); return { url: A + new URL(u).search, html: `<a href="${A}x-generator.html">x</a> 阿里云万网虚机手工关停页面` }; };
  const old = [`${S}/?list_11/100.html`, `${S}/?list_11/52.html`];
  const r = await readSite({ site: `${S}/`, starts: [`${S}/?list_11`, `${S}/`], extra: old, onPage: (p) => pages.push(p.url), getPage, readSitemap: async () => { throw new Error("không được hỏi sitemap"); }, retry: [] });
  assert.deepEqual(pages, [], "chữ của host lạ không vào onPage");
  assert.equal(r.fetched, 0);
  assert.match(r.ended, /cả 2 trang bắt đầu chuyển sang host khác \(chuyển sang host khác \(wanwang\.aliyun\.com\)\)/);
  assert.equal(r.fails.get("chuyển sang host khác (wanwang.aliyun.com)"), 2);
  assert.ok(r.failed.includes(`${S}/?list_11`));
  assert.ok(!got.some((u) => /aliyun/.test(u)), "không theo link của host lạ");
  assert.ok(!old.some((u) => got.includes(u)), "site đã dừng thì không hỏi từng trang cũ");
  assert.match(resultLine({ id: "pingchang-yangzhou", fetched: 0, pages: 0, rows: 0, fails: r.fails, ended: [`pcjx8.com: ${r.ended}`] }), /lỗi: 2 × chuyển sang host khác \(wanwang\.aliyun\.com\), DỪNG pcjx8\.com: cả 2 trang bắt đầu chuyển sang host khác/);
});

test("trang giữa chừng sang host khác: lỗi, trang cũ đó giữ bảng (failed), các trang khác đọc tiếp", async () => {
  const S = "https://x.test", pages = [];
  const getPage = async (u) => (/gone/.test(u) ? { url: "https://parked.example/", html: "<a href='https://parked.example/a-50kw-generator.html'>a</a>" } : { url: u, html: `<a href="/a-50kw-generator.html">a</a>` });
  const r = await readSite({ site: S, starts: [S], extra: [`${S}/gone-100kw-generator.html`], onPage: (p) => pages.push(p.url), getPage, readSitemap: async () => [], retry: [] });
  assert.deepEqual(pages, [S, `${S}/a-50kw-generator.html`]);
  assert.deepEqual(r.failed, [`${S}/gone-100kw-generator.html`, "https://parked.example/"]);
  assert.equal(r.ended, "");
});

test("trang cũ lưu dưới địa chỉ host lạ (xingguang n120: starlightgenset.com qua jsxggx.com): vẫn giữ bảng cũ (carryOver)", async () => {
  const { carryOver } = await import("./crawl-specs.mjs");
  const S = "https://www.jsxggx.com", T = "https://www.starlightgenset.com/1000z4000/29.html";
  const r = await readSite({ site: S, starts: [`${S}/product/p21/`], onPage: () => {}, getPage: async () => ({ url: T, html: "" }), readSitemap: async () => [], retry: [], follow: false });
  const old = [{ n: 120, url: T, title: "t", header: ["| Model | kVA"], rows: ["| XG-1000 | 1000"] }];
  const back = carryOver(old, r.failed, [], 101, (n) => (n === 120 ? `URL: ${T}\nAccessed: 2026-11-13\n\n| Model | kVA\n| XG-1000 | 1000\n` : null));
  assert.deepEqual(back.found.map((t) => [t.n, t.url]), [[101, T]]);
  assert.equal(back.pages.length, 1);
});

test("www / không www, http / https, m. của cùng tên miền KHÔNG tính là host khác", async () => {
  for (const [ask, to] of [["http://x.test/p-50kw-generator.html", "https://www.x.test/p-50kw-generator.html"], ["https://www.x.test/p-50kw-generator.html", "http://x.test/p-50kw-generator.html"], ["https://x.test/p-50kw-generator.html", "https://m.x.test/p-50kw-generator.html"]]) {
    const pages = [];
    const r = await readSite({ site: "https://x.test", starts: [ask], onPage: (p) => pages.push(p.url), getPage: async () => ({ url: to, html: "" }), readSitemap: async () => [], retry: [], follow: false });
    assert.deepEqual(pages, [to], `${ask} → ${to}`);
    assert.equal(r.failed.length, 0);
    assert.equal(r.fails.size, 0);
    assert.deepEqual(r.moved, [], "cùng trang (urlKey) không phải chuyển hướng");
  }
});

test("trang cũ chuyển về trang khác cùng host: báo 'trang đã gỡ, chuyển về <url>', chữ ghi dưới địa chỉ MỚI, trang đích chỉ đọc một lần", async () => {
  const S = "https://www.ettesgenerator.com", T = `${S}/Cummins-series-natural-gas-generator-set-CHPs.html`;
  const old = [`${S}/40kW-gas-generator.html`, `${S}/300kW-gas-generator.html`, `${S}/50kW-gas-generator.html`];
  const pages = [];
  const getPage = async (u) => (/\d+kW-gas-generator/.test(u) ? { url: T, html: `<p>series</p>` } : { url: u, html: "<p>home</p>" });
  const r = await readSite({ site: S, starts: [S], extra: old, onPage: (p) => pages.push(p.url), getPage, readSitemap: async () => [], retry: [] });
  assert.deepEqual(pages, [S, T], "trang đích một lần, dưới địa chỉ của nó");
  assert.ok(!pages.some((u) => old.includes(u)), "không có chữ nào ghi dưới địa chỉ cũ");
  assert.deepEqual(r.moved, old.map((from) => ({ from, to: T })));
  assert.equal(r.failed.length, 0, "trang đã gỡ không phải trang lỗi: bảng cũ không giữ (Khoa: không giữ trang cũ)");
  const line = resultLine({ id: "ettes-power", fetched: r.fetched, pages: 1, rows: 0, moved: r.moved });
  assert.match(line, new RegExp(`, 3 trang đã gỡ, chuyển về ${T.replace(/[.?]/g, "\\$&")} \\(${S.replace(/\./g, "\\.")}/40kW-gas-generator\\.html, `));
  // Trang mới (không có bảng lần trước) chuyển hướng: đọc bình thường, không báo.
  const r2 = await readSite({ site: S, starts: [`${S}/new-100kw.html`], onPage: () => {}, getPage: async () => ({ url: `${S}/new-100kw-generator.html`, html: "" }), readSitemap: async () => [], retry: [], follow: false });
  assert.deepEqual(r2.moved, []);
});

test("movedText: gom theo trang đích, tối đa 5 địa chỉ rồi '+ N trang'", () => {
  const moved = Array.from({ length: 7 }, (_, i) => ({ from: `https://x/${i}`, to: "https://x/s" })).concat([{ from: "https://x/a", to: "https://x/b" }]);
  assert.equal(movedText(moved), ", 7 trang đã gỡ, chuyển về https://x/s (https://x/0, https://x/1, https://x/2, https://x/3, https://x/4 + 2 trang), 1 trang đã gỡ, chuyển về https://x/b (https://x/a)");
  assert.equal(movedText([]), "");
  assert.equal(movedText(undefined), "");
});
