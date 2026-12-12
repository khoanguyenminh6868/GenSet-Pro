// node --test suppliers/crawl-trang-may.test.mjs — trình cào lần 3 (soát #1478 lần 2, N1–N3):
// N1 trang máy đọc trước trang danh sách / phân trang / trang từ khoá "_sp"; trang danh sách mà mọi dòng đã có ở trang
//    khác (cùng tiêu đề cột, cùng tên trang, cùng chữ tần số / nhiên liệu trong địa chỉ) thì không lưu; trang máy không bao giờ bỏ.
// N2 crawl-datasheets đọc không hết thì giữ tờ cũ chưa tải lại.
// N3 chỉ dừng site khi MỌI trang bắt đầu không trả lời.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isListUrl, crawlQueue, dropRepeats, readSite } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const B = "http://x.test";
const netErr = (code) => Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error(code), { code }) });

test("isListUrl: danh sách / phân trang / danh mục / từ khoá là danh sách; trang một máy thì không", () => {
  const list = ["/300kw-yuchai-diesel-generator_sp", "/diesel-generator_sp_2", "/mitsubishi-series_c23_2", "/50hz_c36", "/50hz_br1_2", "/products_9",
    "/product-2.html", "/brands/under-100kva/page/33/", "/search/2.html?id=2&page=2", "/category/productinformation/page/2/", "/product-category/gensets/",
    "/tag/cummins/", "/en/overall-list", "/perkins-gensets-models-list.html", "/gensets?paged=3"];
  const machine = ["/kpx-h1000p-60hz-800kw-1000kva-hyundai-engine-dp222cc-diesel-generator_p1013.html", "/Products-38737575.html", "/products/kp-100.html",
    "/product/eps20cma-3-cummins-20kva-diesel-generator", "/diesel-generator-300kw.html", "/sp-series/kta19.html", "/cummins-6ctaa8-3-g2-200kva", "/", "/products"];
  for (const p of list) assert.equal(isListUrl(B + p), true, p);
  for (const p of machine) assert.equal(isListUrl(B + p), false, p);
  assert.equal(isListUrl(`${B}/a_sp#0kva`), true);
  assert.equal(isListUrl("không phải địa chỉ"), false);
});

test("crawlQueue: trang máy trước trang danh sách dù danh sách có kW và thấy trước; danh sách đọc khi hết trang máy", () => {
  const q = crawlQueue();
  q.add(`${B}/cummins-series`, B, true); // menu (trang đầu, không ghi công suất)
  for (const p of ["/300kw-yuchai-diesel-generator_sp", "/500kw-cummins-diesel-generator_sp", "/diesel-generator_sp_2", "/products_2"]) q.add(B + p, `${B}/k`);
  for (let i = 1; i <= 3; i++) q.add(`${B}/kp-c${i}00p-50hz-${i}00kw-cummins-engine_p${i}.html`, `${B}/k`);
  q.add(`${B}/kp-y100p-yuchai_p9.html`, null); // chỉ có ở sitemap
  const out = []; for (let u; (u = q.next()); ) out.push(u.replace(B, ""));
  assert.equal(out[0], "/cummins-series", "lượt menu vẫn đi trước");
  const lastMachine = Math.max(...out.map((u, i) => (/_p\d+\.html$/.test(u) ? i : -1))), firstList = out.findIndex((u) => isListUrl(B + u));
  assert.ok(lastMachine < firstList, `thứ tự: ${out.join(" ")}`);
  assert.equal(out.length, 9);
  // Đọc một danh sách ra trang máy mới: trang máy đó đi trước các danh sách còn lại.
  const q2 = crawlQueue();
  for (const p of ["/a_sp", "/b_sp", "/c_sp"]) q2.add(B + p, `${B}/k`);
  assert.equal(q2.next(), `${B}/a_sp`);
  q2.add(`${B}/m-50kw_p7.html`, `${B}/a_sp`);
  assert.equal(q2.next(), `${B}/m-50kw_p7.html`);
});

// Trang có bảng như crawl() đưa cho dropRepeats.
const pg = (url, title, rows, header = ["| Model | kW | Engine"]) => ({ url: B + url, title, list: isListUrl(B + url), tables: [{ header, rows }] });
const R = ["| KP-1 | 100 | 6BT", "| KP-2 | 200 | 6CT"];

test("dropRepeats: danh sách lặp lại dòng đã có (cùng tiêu đề cột + tên trang) thì bỏ; dòng chỉ danh sách có thì giữ cả trang", () => {
  const { kept, dropped } = dropRepeats([
    pg("/cummins_sp", "Cummins generator", R),
    pg("/cummins_sp_2", "Cummins generator", [R[1]]), // mọi dòng đã có → bỏ
    pg("/cummins_sp_3", "Cummins generator", [R[0], "| KP-3 | 300 | QSZ"]), // một dòng riêng → giữ nguyên trang
  ]);
  assert.deepEqual(dropped.map((p) => p.url), [`${B}/cummins_sp_2`]);
  assert.deepEqual(kept.map((p) => p.url), [`${B}/cummins_sp`, `${B}/cummins_sp_3`]);
  assert.deepEqual(kept[1].tables[0].rows, [R[0], "| KP-3 | 300 | QSZ"], "trang giữ lại giữ đủ mọi dòng của nó");
});

test("dropRepeats (ca âm): trang máy không bao giờ bỏ; tên trang / tiêu đề cột / Hz / nhiên liệu trong địa chỉ khác thì giữ", () => {
  // Hai trang máy cùng dòng (một bảng của cả dòng máy ở mọi trang): cả hai giữ.
  assert.equal(dropRepeats([pg("/m1_p1.html", "Series A", R), pg("/m2_p2.html", "Series A", R)]).dropped.length, 0);
  // Tên trang khác: catalog lấy hãng / tần số từ tên trang ("CUMMINS Series suppliers,50Hz manufacturer").
  assert.equal(dropRepeats([pg("/a_c1", "CUMMINS Series,50Hz", R), pg("/b_c2", "CUMMINS Series,60Hz", R)]).dropped.length, 0);
  assert.equal(dropRepeats([pg("/a_c1", "Series", R), pg("/b_c2", "Series", R, ["| Model | kVA | Engine"])]).dropped.length, 0, "tiêu đề cột khác");
  assert.equal(dropRepeats([pg("/50hz_c1", "Series", R), pg("/60hz_c1_2", "Series", R)]).dropped.length, 0, "50Hz / 60Hz trong địa chỉ");
  assert.equal(dropRepeats([pg("/gas-generator_sp", "Series", R), pg("/generator_sp", "Series", R)]).dropped.length, 0, "gas trong địa chỉ");
  // Bảng không tiêu đề cột của một máy: tên trang là phần của dòng.
  assert.equal(dropRepeats([pg("/a_sp", "G 10", ["Prime: 10"], []), pg("/b_sp", "G 11", ["Prime: 10"], [])]).dropped.length, 0);
  // Trang máy đọc SAU danh sách vẫn được giữ trước: danh sách cùng dòng (cùng tên trang) bị bỏ, không phải trang máy.
  const r = dropRepeats([pg("/x_sp", "Same", R), pg("/x_p5.html", "Same", R)]);
  assert.deepEqual([r.kept.map((p) => p.url), r.dropped.map((p) => p.url)], [[`${B}/x_p5.html`], [`${B}/x_sp`]]);
});

// Chạy crawl-specs.mjs thật trên site giả (bản sao trong thư mục tạm).
const serve = async (pages) => {
  const hits = [];
  const srv = http.createServer((q, r) => { hits.push(q.url); const b = pages[q.url]; r.writeHead(b == null ? 404 : 200, { "content-type": "text/html" }); r.end(b || ""); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  return { site: `http://127.0.0.1:${srv.address().port}`, hits, close: () => srv.close() };
};
const run = async (site, { specs = null, files = {}, env = {} } = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crawl-may-"));
  for (const d of ["cn", "specs", path.join("sources", "x")]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "crawl-specs.mjs"), path.join(dir, "crawl-specs.mjs"));
  fs.writeFileSync(path.join(dir, "cn", "x.json"), JSON.stringify({ id: "x", website: site, sources: [] }));
  if (specs) fs.writeFileSync(path.join(dir, "specs", "x.json"), JSON.stringify(specs));
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(dir, "sources", "x", `${n}.md`), b);
  const out = await new Promise((ok, no) => execFile(process.execPath, [path.join(dir, "crawl-specs.mjs"), "x"], { env: { ...process.env, ...env } }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so))));
  const f = path.join(dir, "specs", "x.json");
  return { out, found: fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [], files: fs.readdirSync(path.join(dir, "sources", "x")).sort(), drop: () => fs.rmSync(dir, { recursive: true, force: true }) };
};
const table = (title, rows) => `<title>${title}</title><table><tr><th>Model</th><th>Prime kW</th><th>Standby kW</th><th>Engine</th></tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const M = [["KP-C100P", "100", "110", "6BTA5.9-G2"], ["KP-C200P", "200", "220", "6CTAA8.3-G2"], ["KP-C300P", "300", "330", "NTA855-G1A"]];

test("cào thật: trang máy đọc trước; danh sách trùng không lưu (báo ở dòng kết quả), danh sách có dòng riêng thì lưu; chốt trang tính cả", async () => {
  const pages = {
    "/": `<a href="/cummins-diesel-generator_sp">Cummins</a>`,
    "/cummins-diesel-generator_sp": table("Cummins diesel generator", M) + `<a href="/cummins-diesel-generator_sp_2">2</a><a href="/kp-c100p-100kw-cummins_p1.html">a</a><a href="/kp-c200p-200kw-cummins_p2.html">b</a>`,
    "/cummins-diesel-generator_sp_2": table("Cummins diesel generator", M.slice(0, 2)) + `<a href="/cummins-diesel-generator_sp_3">3</a>`,
    "/cummins-diesel-generator_sp_3": table("Cummins diesel generator", [M[2], ["KP-C400P", "400", "440", "KTA19-G3"]]),
    "/kp-c100p-100kw-cummins_p1.html": table("KP-C100P", [M[0], M[1]]),
    "/kp-c200p-200kw-cummins_p2.html": table("KP-C200P", [M[1], M[2]]),
  };
  const s = await serve(pages);
  const r = await run(s.site);
  s.close();
  const urls = [...new Set(r.found.map((t) => t.url.replace(s.site, "")))];
  assert.deepEqual(urls.sort(), ["/cummins-diesel-generator_sp", "/cummins-diesel-generator_sp_3", "/kp-c100p-100kw-cummins_p1.html", "/kp-c200p-200kw-cummins_p2.html"]);
  assert.match(r.out, /^x: 6 trang đọc, 4 trang có bảng, \d+ dòng, bỏ 1 trang mà mọi dòng đã có ở trang khác/m);
  assert.ok(r.found.some((t) => t.rows.some((l) => l.includes("KP-C400P"))), "dòng chỉ trang danh sách có vẫn còn");
  assert.equal(r.files.length, 4, "không tệp nguồn cho trang bỏ");
  // Trang máy đọc trước trang danh sách thứ hai (hits theo thứ tự đọc).
  const at = (p) => s.hits.indexOf(p);
  assert.ok(at("/kp-c100p-100kw-cummins_p1.html") < at("/cummins-diesel-generator_sp_2") && at("/kp-c200p-200kw-cummins_p2.html") < at("/cummins-diesel-generator_sp_2"), s.hits.join(" "));
  r.drop();
  // Lần trước lưu cả trang trùng (nhiều dòng hơn): lần này vẫn ghi, vì dòng của trang bỏ vẫn có ở trang khác.
  const s2 = await serve(pages);
  // Lần trước: mọi trang có bảng (kể cả trang trùng) với đúng số dòng như bây giờ, 11 dòng; lần này lưu 9 + 2 dòng của trang bỏ.
  const lines = [M, M.slice(0, 2), [M[2], ["KP-C400P", "400", "440", "KTA19-G3"]], [M[0], M[1]], [M[1], M[2]]];
  const oldRows = Object.keys(pages).slice(1).map((p, i) => ({ n: 101 + i, url: s2.site + p, title: "cũ", header: ["| Model | Prime kW | Standby kW | Engine"], rows: lines[i].map((m) => `| ${m.join(" | ")}`) }));
  const r2 = await run(s2.site, { specs: oldRows });
  s2.close();
  assert.doesNotMatch(r2.out, /ít hơn lần trước/);
  assert.ok(!r2.found.some((t) => t.title === "cũ"));
  r2.drop();
});

test("N3: một trang bắt đầu treo mà trang chủ trả lời thì không dừng site; mọi trang bắt đầu treo thì dừng", async () => {
  const getPage = async (u) => { if (u.includes("/old-source")) throw netErr("UND_ERR_CONNECT_TIMEOUT"); return { url: u, html: `<a href="/m-50kw_p1.html">m</a>` }; };
  const got = [];
  const r = await readSite({ site: B, starts: [`${B}/old-source`, B], onPage: (p) => got.push(p.url), getPage, readSitemap: async () => [], retry: [1, 1] });
  assert.equal(r.ended, "");
  assert.deepEqual(got, [B, `${B}/m-50kw_p1.html`]);
  assert.equal([...r.fails.values()][0], 1);
  // Ca âm: cả hai trang bắt đầu không trả lời → dừng, nêu đủ số trang, không hỏi trang cũ.
  const asked = [];
  const r2 = await readSite({ site: B, starts: [`${B}/old-source`, B], extra: [`${B}/old-1_p1.html`], onPage: () => {}, getPage: async (u) => { asked.push(u); throw netErr("ENOTFOUND"); }, readSitemap: async () => { throw new Error("không hỏi sitemap"); }, retry: [1] });
  assert.equal(r2.ended, "cả 2 trang bắt đầu không trả lời (DNS (ENOTFOUND), thử 2 lần mỗi trang)");
  assert.equal(asked.length, 4);
  // Một trang bắt đầu từ chối (403), trang kia treo: không phải "không trả lời", nên không dừng theo luật này.
  const r3 = await readSite({ site: B, starts: [`${B}/a`, B], onPage: () => {}, getPage: async (u) => { throw u === B ? netErr("ECONNRESET") : new Error("HTTP 403"); }, readSitemap: async () => [], retry: [1] });
  assert.doesNotMatch(r3.ended, /trang bắt đầu|trang đầu/);
});

test("N2: crawl-datasheets đọc không hết thì giữ tờ cũ chưa tải lại (đánh số lại, tệp khớp URL); đọc hết thì tờ không còn link bị bỏ", async () => {
  const { crawl, carrySheets } = await import("./crawl-datasheets.mjs");
  const mk = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ds-carry-"));
    for (const d of ["cn", "specs", "datasheets", path.join("sources", "x")]) fs.mkdirSync(path.join(root, d), { recursive: true });
    fs.writeFileSync(path.join(root, "cn", "x.json"), JSON.stringify({ id: "x", website: B }));
    fs.writeFileSync(path.join(root, "specs", "x.json"), JSON.stringify([{ n: 101, url: `${B}/p1_p1.html` }, { n: 102, url: `${B}/p2_p2.html` }]));
    const old = [1001, 1002, 1003].map((n, i) => ({ n, url: `${B}/ds/old${i}.pdf`, title: `cũ ${i}`, from: `${B}/p1_p1.html`, header: ["| Model | Prime kVA | Engine"], rows: [`| OLD${i} | 10${i} | 4BT`, `| OLD${i}B | 11${i} | 4BT`] }));
    fs.writeFileSync(path.join(root, "datasheets", "x.json"), JSON.stringify(old));
    for (const t of old) fs.writeFileSync(path.join(root, "sources", "x", `${t.n}.md`), `URL: ${t.url}\nAccessed: 2026-12-01\n\n${t.rows.join("\n")}\n`);
    // Tệp 1003 đã bị thay bằng tờ khác: không mang theo bảng của nó.
    fs.writeFileSync(path.join(root, "sources", "x", "1003.md"), `URL: ${B}/ds/khac.pdf\n\n...\n`);
    fs.writeFileSync(path.join(root, "sources", "x", "2001.md"), "URL: tim-ncc\n");
    return root;
  };
  // Tờ dạng trang HTML (một PDF ngắn thế này là bản scan, không đọc).
  const html = (lines) => ({ pdf: false, html: "<title>Tờ</title>", text: lines.join("\n") });
  const doc = (u) => ({ url: u, ...html(["| Model | Prime kVA | Engine", "| NEW1 | 200 | 6CT", "| NEW2 | 250 | 6CT", "| NEW3 | 300 | 6CT", "| NEW4 | 350 | 6CT", "| NEW5 | 400 | 6CT", "| NEW6 | 450 | 6CT", "| NEW7 | 500 | 6CT"]) }); // ≥ 6 dòng cũ: luật "ít hơn lần trước thì giữ cũ" không xen vào
  const getPage = async (u) => { if (u.includes("p2")) throw netErr("ECONNRESET"); return { html: `<a href="/ds/new.pdf">Datasheet</a><a href="/ds/old0.pdf">Datasheet</a>` }; };
  // Lượt có trang hỏng: old0 tải lại (thay bảng mới), old1 giữ (số mới), old2 bỏ (tệp không khớp); 2001 không đụng.
  const root = mk();
  const r = await crawl("x", { root, getPage, getDoc: async (u) => (u.endsWith("old0.pdf") ? { url: u, ...html(["| Model | Prime kVA | Engine", "| OLD0 | 999 | 4BT", "| OLD0B | 998 | 4BT"]) } : doc(u)), retry: [1] });
  const saved = JSON.parse(fs.readFileSync(path.join(root, "datasheets", "x.json"), "utf8"));
  assert.equal(r.carried, 1);
  assert.deepEqual([...new Set(saved.map((t) => t.url.replace(B, "")))].sort(), ["/ds/new.pdf", "/ds/old0.pdf", "/ds/old1.pdf"]);
  assert.ok(saved.some((t) => t.rows.includes("| OLD0 | 999 | 4BT")) && !saved.some((t) => t.rows.includes("| OLD0 | 100 | 4BT")), "tờ tải lại lấy bảng mới");
  const kept = saved.find((t) => t.url.endsWith("old1.pdf"));
  assert.match(fs.readFileSync(path.join(root, "sources", "x", `${kept.n}.md`), "utf8"), /^URL: http:\/\/x\.test\/ds\/old1\.pdf\nAccessed: 2026-12-01/);
  assert.ok(fs.existsSync(path.join(root, "sources", "x", "2001.md")));
  fs.rmSync(root, { recursive: true, force: true });
  // Ca âm: lượt đọc hết (không lỗi, không còn link) thì tờ cũ không còn link nào dẫn tới không giữ.
  const root2 = mk();
  const r2 = await crawl("x", { root: root2, getPage: async () => ({ html: `<a href="/ds/new.pdf">Datasheet</a>` }), getDoc: async (u) => doc(u), retry: [1] });
  assert.equal(r2.carried, undefined);
  assert.deepEqual([...new Set(JSON.parse(fs.readFileSync(path.join(root2, "datasheets", "x.json"), "utf8")).map((t) => t.url.replace(B, "")))], ["/ds/new.pdf"]);
  fs.rmSync(root2, { recursive: true, force: true });
  // carrySheets: đánh số tiếp từ n, theo urlKey (www. / https) của tờ đã tải.
  const c = carrySheets([{ n: 1001, url: `${B}/a.pdf`, rows: ["x"] }, { n: 1002, url: `${B}/b.pdf`, rows: ["y"] }], new Set(["//x.test/a.pdf"]), 1999, (n) => `URL: https://www.x.test/${n === 1002 ? "b" : "a"}.pdf\n`);
  assert.deepEqual([c.found.map((t) => [t.url, t.n]), c.n], [[[`${B}/b.pdf`, 1999]], 20001]);
});
