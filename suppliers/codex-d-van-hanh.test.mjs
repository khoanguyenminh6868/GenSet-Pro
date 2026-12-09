// Nhóm D vận hành của config-bot (R238–R273, soát cũ): mỗi test đỏ trên mã gốc 576690cc, xanh sau khi sửa.
// Không mạng, không git / gh thật, không agent; chỉ ghi thư mục tạm.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "codex-d-vh-"));
process.env.GENBID_INGEST_TOKEN_FILE = path.join(TMP, "token");
fs.writeFileSync(process.env.GENBID_INGEST_TOKEN_FILE, "tok-test\n");
process.env.GENBID_WEB = "http://stub.invalid";
process.env.GENBID_DOC_CACHE = path.join(TMP, "doc-cache");
process.env.GENBID_WEB_MEMO = path.join(TMP, "web-memo");
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
delete process.env.GENBID_LOCAL_SUPPLIERS;
delete process.env.GENBID_CATALOG_DRY;
const C = await import("./config-bot.mjs");
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => { throw new Error(`test gọi mạng: ${url}`); };
test.after(() => { globalThis.fetch = realFetch; fs.rmSync(TMP, { recursive: true, force: true }); });

let seq = 0;
const tmpDir = (name) => { const d = path.join(TMP, `${name}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
const read = (dir, f) => fs.readFileSync(path.join(dir, f), "utf8");

// ---------- R239: reqHash theo đúng chữ agent đọc ----------
const H = "| Model | Prime kVA | Prime kW | Engine |";
const sup = (id, rows, o = {}) => ({ id, country: "CN", role: "genset_oem", status: "partial", confidence: "medium", names: { en: id.toUpperCase() },
  website: null, sources: [], specTables: [{ n: 101, title: "Cummins gensets 50Hz", header: [H], rows }], ...o });
const BAND = sup("cn-band", ["| A-398 | 398 | 318.4 | 6LTAA8.9-G2 |", "| A-480 | 480 | 384 | NTA855-G4 |"]);
const HSMT = "Chương V. Yêu cầu về kỹ thuật\n1. Máy phát điện diesel công suất liên tục 400 kVA, 50 Hz, 3 pha.\n";
const docWith = (notice) => async (coll) => {
  if (coll === "analysis") return { result: { keyInfo: { generatorCapacity: "400 kVA", bidName: "Mua sắm máy phát điện 400 kVA" }, technicalSpecs: [] } };
  if (coll === "hsmt") return { textChunks: 1 };
  if (coll === "hsmttext") return { text: HSMT };
  if (coll === "notice") return notice;
  return undefined;
};
const io = (notice) => ({ doc: docWith(notice), allDocs: async () => { throw new Error("allDocs không được gọi"); }, memoDir: path.join(TMP, "no-memo"), today: "2026-12-09" });
test("R239: webform / thông báo đổi → reqHash đổi (băm đúng chữ agent đọc); không đổi → giữ", async () => {
  const a = await C.prep("IB0000000001", tmpDir("h1"), { origin: "cn" }, [BAND], null, io({ info: "Thông báo A", chapters: [{ name: "V", text: "Yêu cầu 400 kVA" }] }));
  const b = await C.prep("IB0000000001", tmpDir("h2"), { origin: "cn" }, [BAND], null, io({ info: "Thông báo A", chapters: [{ name: "V", text: "Yêu cầu 500 kVA" }] }));
  const a2 = await C.prep("IB0000000001", tmpDir("h3"), { origin: "cn" }, [BAND], null, io({ info: "Thông báo A", chapters: [{ name: "V", text: "Yêu cầu 400 kVA" }] }));
  assert.notEqual(a.reqHash, b.reqHash);
  assert.equal(a.reqHash, a2.reqHash);
  // Không có thông báo: băm vẫn là băm của chữ HSMT (như cũ).
  const none = await C.prep("IB0000000001", tmpDir("h4"), { origin: "cn" }, [BAND], null, io(undefined));
  assert.equal(none.reqHash, C.reqHashOf(HSMT, ""));
});
test("R239 (b): đổi dòng Trạng thái / Thời điểm của notice.info → băm không đổi; danh mục hàng đổi → băm đổi; chỉ có info → băm như main", async () => {
  const ch = [{ name: "V", text: "Yêu cầu 400 kVA" }];
  const a = await C.prep("IB0000000001", tmpDir("i1"), { origin: "cn" }, [BAND], null, io({ info: "Trạng thái: Chưa đóng thầu\nThời điểm đóng thầu: 10/12/2026", chapters: ch, goods: "Máy phát 400 kVA" }));
  const b = await C.prep("IB0000000001", tmpDir("i2"), { origin: "cn" }, [BAND], null, io({ info: "Trạng thái: Đã đóng thầu\nThời điểm đóng thầu: 12/12/2026", chapters: ch, goods: "Máy phát 400 kVA" }));
  const g = await C.prep("IB0000000001", tmpDir("i3"), { origin: "cn" }, [BAND], null, io({ info: "Trạng thái: Chưa đóng thầu\nThời điểm đóng thầu: 10/12/2026", chapters: ch, goods: "Máy phát 500 kVA" }));
  assert.equal(a.reqHash, b.reqHash);
  assert.notEqual(a.reqHash, g.reqHash);
  const info = await C.prep("IB0000000001", tmpDir("i4"), { origin: "cn" }, [BAND], null, io({ info: "Trạng thái: Chưa đóng thầu" }));
  assert.equal(info.reqHash, C.reqHashOf(HSMT, ""));
});

// ---------- R243: cỡ ghi dự phòng so số dự phòng ----------
test("R243: webInBand cỡ standby so số standby (không chia 1,1)", () => {
  const cap = { value: 100, unit: "kVA", rating: "standby" };
  assert.equal(C.webInBand({ kVA: 100, rating: "standby" }, cap), true);
  assert.equal(C.webInBand({ kVA: 100, rating: "prime" }, cap), true);
  // Cỡ prime / không ghi mức: như cũ (standby ÷ 1,1).
  assert.equal(C.webInBand({ kVA: 100, rating: "standby" }, { value: 100, unit: "kVA" }), false);
  assert.equal(C.webInBand({ kVA: 110, rating: "standby" }, { value: 100, unit: "kVA" }), true);
});

// ---------- R238: header bảng theo chỉ số bảng ----------
test("R238: trang nhiều bảng header khác nhau → mỗi bảng một dòng header; trang một header như cũ", async () => {
  const H2 = "| Model | Standby kVA | Standby kW | Engine |";
  const multi = sup("cn-multi", ["| M-1 | 400 | 320 | 6LTAA8.9-G2 |"], { specTables: [
    { n: 101, title: "T1", header: [H], rows: ["| M-1 | 400 | 320 | 6LTAA8.9-G2 |"] },
    { n: 101, title: "T2", header: [H2], rows: ["| M-2 | 440 | 352 | NTA855-G4 |"] }] });
  const dir = tmpDir("hdr");
  await C.prep("IB0000000002", dir, { origin: "cn" }, [multi], null, io(undefined));
  const md = read(dir, "catalog.md");
  const lines = md.split("\n").filter((l) => l.startsWith("- cn-multi n 101"));
  assert.equal(lines.length, 2, lines.join("\n"));
  assert.ok(lines.some((l) => l.includes("Prime kVA")) && lines.some((l) => l.includes("Standby kVA")));
  assert.ok(lines.every((l) => / bảng \d+:/.test(l)));
  const one = tmpDir("hdr1");
  await C.prep("IB0000000002", one, { origin: "cn" }, [BAND], null, io(undefined));
  assert.ok(read(one, "catalog.md").split("\n").some((l) => /^- cn-band n 101: /.test(l)), "một bảng: khoá như cũ");
});

// ---------- R241 / R242: save ----------
const okFetch = (body, headers = {}) => async () => new Response(body, { status: 200, headers: { "content-type": "text/html", ...headers } });
const FC_OFF = { hasKey: () => false, shouldRetry: () => false };
test("R241: save chọn số lớn nhất + 1 (khe trống không bị đè), hai lệnh song song không ra cùng số", async () => {
  const dir = tmpDir("save");
  fs.mkdirSync(path.join(dir, "web"));
  fs.writeFileSync(path.join(dir, "web", "1.txt"), "URL: a\n");
  fs.writeFileSync(path.join(dir, "web", "3.txt"), "URL: c\n"); // khe: không có 2
  const [x, y] = await Promise.all([
    C.save(dir, "https://a.example/1", { fetchImpl: okFetch("<p>một</p>"), fc: FC_OFF }),
    C.save(dir, "https://a.example/2", { fetchImpl: okFetch("<p>hai</p>"), fc: FC_OFF })]);
  assert.notEqual(x, y);
  assert.equal(read(dir, "web/3.txt"), "URL: c\n", "trang cũ còn nguyên");
  assert.ok(read(dir, x).includes("một") || read(dir, y).includes("một"));
  assert.ok(read(dir, x).includes("URL: https://a.example/") && read(dir, y).includes("URL: https://a.example/"));
  assert.deepEqual([x, y].sort(), ["web/4.txt", "web/5.txt"]);
});
test("R242: save không đọc trang quá WEB_MAX_BYTES", async () => {
  const dir = tmpDir("big");
  const big = "x".repeat(C.WEB_MAX_BYTES + 10);
  await assert.rejects(C.save(dir, "https://a.example/big", { fetchImpl: okFetch(big), fc: { hasKey: () => true, shouldRetry: () => true, scrape: async () => { throw new Error("không được gọi Firecrawl"); } } }), /quá lớn/);
  // Content-Length khai báo quá lớn: bỏ ngay.
  await assert.rejects(C.save(dir, "https://a.example/big2", { fetchImpl: okFetch("nhỏ", { "content-length": String(C.WEB_MAX_BYTES + 1) }), fc: FC_OFF }), /quá lớn/);
  const ok = await C.save(dir, "https://a.example/ok", { fetchImpl: okFetch("<p>nhỏ</p>"), fc: FC_OFF });
  assert.match(ok, /^web\/\d+\.txt$/);
});

// ---------- R253: cache định mức theo dấu thay đổi NCC ----------
test("R253: NCC cũ có nguồn mới thì sourceRatings tính lại (khoá cache gồm dấu thay đổi)", () => {
  const dir = tmpDir("rt");
  const s1 = { id: "ncc-a", sources: [{ n: 1, url: "https://a/1", accessedAt: "2026-12-01" }], specTables: [] };
  const a = C.sourceRatings([s1], dir);
  assert.equal(C.sourceRatings([s1], dir), a, "không đổi: dùng lại cache");
  const s2 = { ...s1, sources: [...s1.sources, { n: 1002, url: "https://a/2", accessedAt: "2026-12-09" }] };
  assert.notEqual(C.sourceRatings([s2], dir), a, "có nguồn mới: tính lại");
});

// ---------- R254: mỗi đầu dải một tờ ----------
test("R254: altColumns ghi src của từng đầu dải kVA / hiệu suất theo tờ của nó", () => {
  const row = (sheet, kVA, eff) => ({ model: "X1", hz: 50, duty: "Cont.", phase: 3, rise: "125/40", volt: 400, kVA, eff, lines: [`dòng ${sheet}`], supplierId: "s", n: sheet, url: `https://u/${sheet}` });
  const lab = C.altColumns([row(1001, 500, 94), row(1002, 550, 95), row(1003, 520, 93)], { hz: 50, rating: "prime" });
  assert.deepEqual(lab.kVA, { min: 500, max: 550 });
  assert.equal(lab.srcs.kVA.min.n, 1001);
  assert.equal(lab.srcs.kVA.max.n, 1002);
  assert.equal(lab.srcs.eff.min.n, 1003);
  assert.equal(lab.srcs.eff.max.n, 1002);
  assert.deepEqual(lab.srcs.kVA.max.lines, ["dòng 1002"]);
  assert.equal(lab.src.n, 1001, "src cũ giữ nguyên (tờ đầu tiên)");
});

// ---------- R263: hai mục cùng NCC ----------
test("R263: hai mục cùng NCC trong một lượt: số nguồn nối tiếp, không đè tệp / bản ghi", () => {
  const page = (u) => `URL: ${u}\nAccessed: 2026-12-09\n\nnội dung\n`;
  const pages = { "web/1.txt": page("https://x.example/a"), "web/2.txt": page("https://x.example/b") };
  const entry = (file, n) => ({ id: "ncc-moi", country: "CN", role: "genset_oem", website: "https://x.example", names: { en: "X" }, confidence: "medium",
    sources: [{ n, file, tier: "A", quote: "q" }], specTables: [{ n, title: "t", header: ["| a |"], rows: ["| 1 |"] }] });
  const out = C.catalogRecords([entry("web/1.txt", 1), entry("web/2.txt", 1)], { existing: new Map(), readWeb: (f) => pages[f] || null, today: "2026-12-09" });
  assert.equal(out.length, 2);
  const [a, b] = out;
  assert.deepEqual(a.rec.sources.map((x) => x.n), [2001]);
  assert.deepEqual(b.rec.sources.map((x) => x.n), [2001, 2002], "mục sau xây tiếp trên mục trước");
  assert.deepEqual(Object.keys(b.files), ["sources/ncc-moi/2002.md"]);
  assert.equal(b.rec.specTables.length, 2);
  assert.deepEqual(b.rec.specTables.map((t) => t.n), [2001, 2002]);
  assert.equal(a.isNew, true);
  assert.equal(b.isNew, true);
});

// ---------- R266: allSettled ----------
test("R266: settleAll chờ mọi cỡ xong kể cả khi một cỡ lỗi sớm", async () => {
  let slowDone = false;
  const t0 = Date.now();
  const res = await C.settleAll([0, 1], async (x) => {
    if (x === 0) throw new Error("prep lỗi");
    await new Promise((r) => setTimeout(r, 60)); slowDone = true; return "xong";
  });
  assert.equal(slowDone, true, "cỡ chậm đã xong trước khi settleAll trả");
  assert.equal(res[0].ok, false); assert.equal(res[0].error.message, "prep lỗi");
  assert.deepEqual(res[1], { ok: true, value: "xong" });
  assert.ok(Date.now() - t0 >= 50);
});

// ---------- R267: dừng giữa chừng xét trước result.json ----------
test("R267: lượt dừng giữa chừng không có result.json mà có kết quả cũ → giữ kết quả cũ", () => {
  const dir = tmpDir("stopped");
  const prev = { configs: [{ rank: 1 }], notes: ["x"] };
  const o = C.runOutcome(dir, { stdout: "", error: { message: "quá 40 phút" } }, prev, new Date("2026-12-09T10:00:00Z"));
  assert.ok(o.kept, JSON.stringify(o));
  assert.equal(o.kept.configs.length, 1);
  assert.match(o.kept.notes.at(-1), /bị dừng giữa chừng \(quá 40 phút\)/);
  // Không kết quả cũ → báo lỗi thiếu result.json như trước.
  assert.match(C.runOutcome(dir, { stdout: "", error: { message: "quá 40 phút" } }, null).error, /Agent không trả kết quả: quá 40 phút/);
  // Có result.json và kết thúc đủ → để đọc như thường.
  fs.writeFileSync(path.join(dir, "result.json"), "{}");
  assert.deepEqual(C.runOutcome(dir, { stdout: "", error: null, status: 0 }, prev).kept ? "kept" : "ok", "kept"); // stdout rỗng = không dòng kết thúc = dừng
});

// ---------- R269 / R270: savePages ----------
const webCfg = (url, file = "web/1.txt") => ({ rank: 1, engine: { model: "P158LE", make: "Doosan", src: { kind: "internet", url, file, quote: "Engine" } } });
const runDir = (txt) => { const d = tmpDir("run"); fs.mkdirSync(path.join(d, "web")); fs.writeFileSync(path.join(d, "web", "1.txt"), txt); return d; };
test("R269: URL chỉ khác hoa / thường ở đường dẫn → hai tệp khác nhau; host hoa / thường vẫn là một", () => {
  const root = tmpDir("root"), sourcesDir = tmpDir("src");
  const name = (url) => { const r = { configs: [webCfg(url)] }; C.savePages(r, runDir(`URL: ${url}\nAccessed: 2026-12-09\n\nEngine\n`), { key: "IB2", root, sourcesDir }); return r.configs[0].engine.src.saved; };
  assert.notEqual(name("https://x.example/ModelA.pdf"), name("https://x.example/modela.pdf"));
  assert.equal(name("https://X.Example/same.pdf"), name("https://x.example/same.pdf"));
});
test("R270: savePages deferPrune không xoá trang cũ cho tới khi gọi prune()", () => {
  const root = tmpDir("root2"), sourcesDir = tmpDir("src2");
  const r1 = { configs: [webCfg("https://x.example/old.pdf")] };
  C.savePages(r1, runDir("URL: https://x.example/old.pdf\nAccessed: 2026-12-09\n\nEngine\n"), { key: "IB3", root, sourcesDir });
  const old = path.join(root, r1.configs[0].engine.src.saved);
  assert.ok(fs.existsSync(old));
  const r2 = { configs: [webCfg("https://x.example/new.pdf")] };
  const s = C.savePages(r2, runDir("URL: https://x.example/new.pdf\nAccessed: 2026-12-09\n\nEngine\n"), { key: "IB3", root, sourcesDir, deferPrune: true });
  assert.ok(fs.existsSync(old), "chưa đăng kết quả mới: trang cũ còn");
  assert.equal(typeof s.prune, "function");
  s.prune();
  assert.ok(!fs.existsSync(old));
  assert.ok(fs.existsSync(path.join(root, r2.configs[0].engine.src.saved)));
  // Mặc định (không defer) vẫn xoá ngay như cũ.
  const r3 = { configs: [] };
  C.savePages(r3, tmpDir("empty"), { key: "IB3", root, sourcesDir });
  assert.ok(!fs.existsSync(path.join(root, r2.configs[0].engine.src.saved)));
});

// ---------- R272: configreq mới hơn không bị đè ----------
test("R272: requestNewer", () => {
  assert.equal(C.requestNewer({ requestedAt: "2026-12-09T10:05:00Z" }, { requestedAt: "2026-12-09T10:00:00Z" }), true);
  assert.equal(C.requestNewer({ requestedAt: "2026-12-09T10:00:00Z" }, { requestedAt: "2026-12-09T10:00:00Z" }), false);
  assert.equal(C.requestNewer(null, { requestedAt: "2026-12-09T10:00:00Z" }), false);
  assert.equal(C.requestNewer({ requestedAt: "2026-12-09T09:00:00Z" }, { requestedAt: "2026-12-09T10:00:00Z" }), false);
});
test("R272 / R273 / R266 / R270: answer nối đúng các hàm trên (dò mã)", () => {
  const m = fs.readFileSync(path.join(HERE, "config-bot.mjs"), "utf8");
  const a = m.slice(m.indexOf("async function answer(req, suppliers)"), m.indexOf("// The price request to send again after a new configmatch"));
  assert.match(a, /await doc\("configreq", key\)[\s\S]*requestNewer\(cur, req\)/, "R272: đọc lại configreq trước khi ghi");
  assert.match(a, /await settleAll\(sizes/, "R266");
  assert.doesNotMatch(a, /Promise\.all\(sizes/, "R266");
  assert.match(a, /deferPrune: true/, "R270");
  assert.ok(a.indexOf("prunes) {") > a.indexOf("await done({ result, error: \"\" })"), "R270: prune sau khi đăng");
  assert.match(a, /reqHash: info\.reqHash \}\)/, "R273: luôn truyền băm lượt này");
  assert.doesNotMatch(a, /unverified\) \? "" : info\.reqHash/, "R273");
  assert.ok(a.indexOf("runOutcome(dir, r, prevResult)") > 0, "R267");
});

// ---------- R247: check lũy đẳng ở câu "Chưa có nhà cung cấp" ----------
test("R247: cấu hình không NCC nào chào: check lần hai không thêm lại câu gap", async () => {
  const { runsOf, readBundle, tmpDir: fxTmp } = await import("./fixtures/runs/regress.mjs");
  const r = runsOf("config")[0], b = readBundle(r.input), dir = fxTmp(r.tender);
  try {
    for (const [f, text] of Object.entries(b.sources || {})) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
    const input = JSON.parse(JSON.stringify(b.result));
    input.configs[0].engine = { model: "ZZ9999-NOSUP", make: "Zzz", src: { kind: "internet", url: "https://x.example", file: "web/1.txt", quote: "ZZ9999-NOSUP" } };
    delete input.configs[0].genset; delete input.configs[0].alternator; delete input.configs[0].controller; input.configs[0].suppliers = [];
    const run = (res) => C.check(JSON.parse(JSON.stringify(res)), { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, sourcesDir: dir });
    const GAP = "Chưa có nhà cung cấp nào trong hệ thống có dòng bảng chào đúng cấu hình này.";
    const one = run(input), two = run(one.result);
    const cnt = (o) => (o.result.configs.find((c) => c.engine?.model === "ZZ9999-NOSUP")?.gaps || []).filter((g) => g === GAP).length;
    assert.equal(cnt(one), 1);
    assert.equal(cnt(two), 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
