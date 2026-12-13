// Bộ chạy hành vi THẬT (soát #1497 lần 4, N3): nạp NGUYÊN VĂN thân hàm từ genbid-sync.js vào `vm` với đồ giả cho mạng / tệp / OCR / web,
// rồi chạy histReadConfig và historyConfigRound. Khác các test "dây" (so chữ bằng regex): ở đây hỏng hành vi là đỏ.
// Không mở trang, không chạy OCR, không chạm web hay Supabase.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
const fnSrc = (name) => { const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m")); assert.ok(m, name); return SRC.slice(m.index, SRC.indexOf("\n}\n", m.index) + 3); };

// Chữ HSMT dài (≈ 6 KB sau khi cắt gọn), có yêu cầu kỹ thuật nhưng KHÔNG có công suất: ca IB2300279095.
const LONG = Array.from({ length: 300 }, (_, i) => `Dòng ${i}: Xuất xứ: G7; hãng sản xuất động cơ: Cummins; bộ điều khiển: Deepsea; số lượng ${i % 3 + 1} bộ.`).join("\n");
const POWER = "Máy phát điện công suất 500 kVA, xuất xứ G7, hãng sản xuất Cummins, số lượng 01 bộ.";

// ---------- histReadConfig ----------
function readEnv({ known = "", web = "", files = [], texts = {}, download = true, checks = [] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bh1497-"));
  const calls = { ps: [], read: [] };
  const sandbox = {
    ...P, path, fs, ROOT: root, agentStarted: true, console,
    log: () => {}, now: () => "t", opt: () => false,
    hsmtText: async () => known,
    readNotice: async () => ({ chapters: web ? [{ name: "Chương V. Yêu cầu kỹ thuật", text: web }] : [] }),
    snippet: async () => ({ files }),
    ps: (script, args, min) => {
      calls.ps.push({ script, args, min });
      if (!download) return 0;
      const list = args[1], dir = args[3], lines = fs.readFileSync(list, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
      for (const l of lines) { const name = l.slice(l.indexOf(",") + 1); fs.mkdirSync(path.join(dir, "IB1"), { recursive: true }); fs.writeFileSync(path.join(dir, "IB1", name), "x"); }
      return 0;
    },
    histFileText: (f) => (calls.read.push(path.basename(f)), texts[path.basename(f)] ?? ""),
    histFileTextRo: async (f) => (calls.read.push(path.basename(f)), texts[path.basename(f)] ?? ""),
  };
  vm.createContext(sandbox);
  vm.runInContext(fnSrc("histReadConfig"), sandbox);
  let n = 0;
  const ro = { until: Infinity, check: async () => checks[n++] || "" };
  return { run: (withRo = false) => vm.runInContext("histReadConfig(ctx, page, d, ro)", Object.assign(sandbox, { ctx: {}, page: {}, d: { notifyNo: "IB1", url: "https://muasamcong.mof.gov.vn/x" }, ro: withRo ? ro : null })), calls, root };
}
const plain = (x) => JSON.parse(JSON.stringify(x)); // vm: đối tượng khác "realm", deepStrictEqual cần bản sao thường
const F = (name, id = 1) => ({ id, name });

test("histReadConfig (IB2300279095): chữ HSMT sẵn có 5.9 KB không thấy công suất, không tệp hợp → giữ chữ đó, không ghi trống", async () => {
  const e = readEnv({ known: LONG, files: [F("Ban ve mat bang.pdf")] });
  const cfg = await e.run();
  assert.ok(cfg.text.length > 1000, `chữ giữ lại (${cfg.text.length})`);
  assert.match(cfg.src, /^HSMT trên web/);
  assert.equal(cfg.kvas.length, 0);
  assert.equal(e.calls.ps.length, 0, "không tải gì");
  fs.rmSync(e.root, { recursive: true, force: true });
});

test("histReadConfig: tệp Chương V chỉ 15 ký tự không đè chữ web dài (N1); tệp thấy công suất thì thắng; nguồn nêu đúng tệp đã cho chữ", async () => {
  const short = readEnv({ known: LONG, files: [F("Chương V.pdf")], texts: { "Chương V.pdf": "Số lượng: 01 bộ" } });
  const c1 = await short.run();
  assert.ok(c1.text.length > 1000 && /^HSMT trên web/.test(c1.src), c1.src);
  const pw = readEnv({ known: LONG, files: [F("E-HSMT.pdf", 1), F("Chương V.pdf", 2)], texts: { "E-HSMT.pdf": "", "Chương V.pdf": POWER } });
  const c2 = await pw.run();
  assert.ok(c2.kvas.length > 0);
  assert.equal(c2.src.replace(/ \(bản scan.*$/, ""), "tệp HSMT: Chương V.pdf", "tệp E-HSMT chung đã bỏ qua (không chữ) không được nêu");
  for (const e of [short, pw]) fs.rmSync(e.root, { recursive: true, force: true });
});

// Tệp tên mở rộng (#1594): chỉ phần máy phát được nhận; tệp Chương V thật vẫn đọc như cũ.
test("histReadConfig: Chương III / YCKT chỉ cho công suất của máy phát; không có phần máy phát thì không ghi chữ; có chữ web thì Chương III không được đọc", async () => {
  const THUE = "Máy hàn 23 kW\nMáy cắt thép 5 kW\nMáy biến áp 250 kVA\n" + "Nhà thầu nộp hồ sơ đúng hạn theo quy định của bên mời thầu.\n".repeat(5); // trên 200 ký tự: không bị coi là bản scan
  const run = async (o, ro) => { const e = readEnv(o); const c = plain(await e.run(ro)); fs.rmSync(e.root, { recursive: true, force: true }); return { c, read: e.calls.read }; };
  for (const ro of [false, true]) {
    const a = await run({ files: [F("Chương III.pdf")], texts: { "Chương III.pdf": THUE + "\n" + POWER } }, ro);
    assert.deepEqual(a.c.kvas, [{ v: 500, u: "kVA" }]);
    assert.doesNotMatch(a.c.text, /Máy hàn|biến áp/);
    const b = await run({ files: [F("Chương III.pdf")], texts: { "Chương III.pdf": THUE } }, ro);
    assert.deepEqual([b.c.kvas, b.c.text], [[], ""]);
    assert.match(b.c.src, /không có phần yêu cầu máy phát điện/);
    const w = await run({ known: LONG, files: [F("Chương III.pdf")], texts: { "Chương III.pdf": POWER } }, ro);
    assert.deepEqual(w.read, []); assert.match(w.c.src, /^HSMT trên web/); // chữ web thắng, không đọc Chương III
    const k = await run({ known: LONG, files: [F("YCKT.pdf")], texts: { "YCKT.pdf": THUE } }, ro);
    assert.match(k.c.src, /^HSMT trên web/); assert.deepEqual(k.c.kvas, []); // YCKT không có máy phát: không đè chữ web
    const v = await run({ files: [F("Chương V.pdf"), F("YCKT.pdf", 2)], texts: { "Chương V.pdf": THUE, "YCKT.pdf": POWER } }, ro);
    assert.deepEqual(v.read, ["Chương V.pdf"]); assert.equal(v.c.kvas.length, 3); // đường Chương V: y như cũ, không chốt nội dung
  }
});

test("histReadConfig: scan không ra chữ → giữ chữ web; tải tệp lỗi: có chữ sẵn thì giữ, không có thì null (thử lại lần sau)", async () => {
  const scan = readEnv({ known: LONG, files: [F("Chương V.pdf")], texts: { "Chương V.pdf": "" } });
  assert.match((await scan.run()).src, /^HSMT trên web/);
  const fail = readEnv({ known: LONG, files: [F("Chương V.pdf")], download: false });
  assert.match((await fail.run()).src, /^HSMT trên web/);
  const none = readEnv({ known: "", files: [F("Chương V.pdf")], download: false });
  assert.equal(await none.run(), null);
  // Không chữ sẵn có, không tệp: config trống có lý do (như cũ).
  const empty = readEnv({ files: [] });
  const c = await empty.run();
  assert.equal(c.text, ""); assert.equal(c.src, "không có tệp HSMT");
  for (const e of [scan, fail, none, empty]) fs.rmSync(e.root, { recursive: true, force: true });
});

test("histReadConfig (Sync, ro): hết giờ / nhường ở đầu, sau tải → { stopped } và không đọc tệp nào", async () => {
  const mk = (checks) => readEnv({ known: "", files: [F("Chương V.pdf")], texts: { "Chương V.pdf": POWER }, checks });
  const head = mk(["hết giờ"]);
  assert.deepEqual(plain(await head.run(true)), { stopped: "hết giờ" });
  assert.equal(head.calls.ps.length, 0, "không tải");
  const afterDl = mk(["", "nhường"]);
  assert.deepEqual(plain(await afterDl.run(true)), { stopped: "nhường" });
  assert.equal(afterDl.calls.ps.length, 1); assert.equal(afterDl.calls.read.length, 0, "không đọc tệp");
  const ok = mk([]);
  const cfg = await ok.run(true);
  assert.ok(cfg.kvas.length); assert.deepEqual(ok.calls.read, ["Chương V.pdf"]);
  for (const e of [head, afterDl, ok]) fs.rmSync(e.root, { recursive: true, force: true });
});

// ---------- historyConfigRound ----------
function roundEnv({ results, cur = {}, key = "", dry = false, yieldAfter = 0 }) {
  const clk = { t: 1e9 }, files = {}, posts = [];
  let i = 0, yielded = 0;
  const sandbox = {
    ...P, console, Date: { now: () => clk.t },
    Captcha: class Captcha extends Error {},
    log: () => {}, now: () => "t",
    opt: (k) => (k === "key" ? key || false : k === "dry" ? dry : false),
    readJson: (f, d) => (f in files ? JSON.parse(files[f]) : d), writeJson: (f, v) => { files[f] = JSON.stringify(v); },
    HISTCFG_FILE: "histcfg", REQFAIL_FILE: "reqfail", REQSLOW_FILE: "reqslow",
    allDocs: async () => (key ? [{ data: { notifyNo: key, bidName: "Máy phát điện", url: "https://x" } }] : []), isGenset: () => true, histNeedsConfig: () => true,
    docs: async (coll, id) => [{ data: cur[id] || { notifyNo: id } }],
    post: async (rows) => { posts.push(...rows); },
    histReadConfig: async (ctx, page, d) => { const r = results[i++]; if (typeof r === "function") return r(clk, d); if (r instanceof Error) throw r; return r; },
  };
  vm.createContext(sandbox);
  vm.runInContext(fnSrc("historyConfigRound"), sandbox);
  const page = { waitForTimeout: async () => {} };
  const list = (n) => Array.from({ length: n }, (_, k) => ({ notifyNo: "G" + (k + 1), bidName: "Máy phát điện", url: "https://x" }));
  return { clk, files, posts, run: (n) => vm.runInContext("historyConfigRound(page, {}, { list: list, until: Date.now() + 300000, yieldIf: yieldIf })", Object.assign(sandbox, { page, list: key ? null : list(n), yieldIf: async () => ++yielded > yieldAfter && yieldAfter > 0 })) };
}
const cfgOf = (text, kvas = []) => ({ kvas, text, src: "s", at: "t" });

test("historyConfigRound: gói hết giờ sau 3 phút → không ghi web, không cache, không tính lỗi, có dấu 'quá lâu', dừng vòng (gói sau không đọc)", async () => {
  const e = roundEnv({ results: [(clk) => { clk.t += 180e3; return { stopped: "hết giờ" }; }, cfgOf("không được đọc")] });
  const out = await e.run(2);
  assert.equal(e.posts.length, 0);
  assert.equal(e.files.histcfg, undefined, "không ghi cache config");
  assert.equal(e.files.reqfail, undefined, "không tính lỗi đọc");
  assert.equal(JSON.parse(e.files.reqslow).G1.n, 1);
  assert.match(out, /0\/2 gói đã đọc/); assert.match(out, /1 gói quá lâu/);
});

test("historyConfigRound: hết giờ khi gói mới chạy vài giây, hay 'nhường' → không dấu 'quá lâu'; vẫn không ghi gì", async () => {
  const a = roundEnv({ results: [{ stopped: "hết giờ" }] });
  await a.run(1);
  assert.equal(a.files.reqslow, undefined); assert.equal(a.posts.length, 0);
  const b = roundEnv({ results: [(clk) => { clk.t += 400e3; return { stopped: "nhường" }; }] });
  const out = await b.run(1);
  assert.equal(b.files.reqslow, undefined); assert.equal(b.posts.length, 0); assert.match(out, /nhường/);
});

test("historyConfigRound: config mới ngắn hơn quá nửa không đè chữ dài đang có trên web; --key (đọc lại) thì đè; config rỗng không bao giờ đè", async () => {
  const old = { notifyNo: "G1", config: cfgOf("x".repeat(5941)) };
  const list = roundEnv({ results: [cfgOf("Số lượng: 01 bộ")], cur: { G1: old } });
  await list.run(1);
  assert.equal(list.posts.length, 1);
  assert.equal(list.posts[0].data.config.text.length, 5941, "chữ web còn nguyên");
  assert.ok(list.files.histcfg, "cache máy vẫn ghi đã đọc");
  const key = roundEnv({ results: [cfgOf("Số lượng: 01 bộ")], cur: { G1: old }, key: "G1" });
  await key.run(0);
  assert.equal(key.posts.length, 1);
  assert.equal(key.posts[0].data.config.text, "Số lượng: 01 bộ", "--key: đọc lại chủ ý, bản mới có chữ đè");
  const empty = roundEnv({ results: [cfgOf("")], cur: { G1: old } });
  await empty.run(1);
  assert.equal(empty.posts[0].data.config.text.length, 5941);
});

test("historyConfigRound: lượt có 1 gói ném lỗi được đếm; gói đọc được thì ghi config", async () => {
  const e = roundEnv({ results: [cfgOf("Máy 500 kVA", [{ v: 500, u: "kVA" }]), new Error("mạng lỗi")] });
  await e.run(2);
  assert.equal(e.posts.length, 1); assert.equal(e.posts[0].id, "G1");
  assert.deepEqual(JSON.parse(e.files.reqfail), { G2: 1 });
});

// ---------- histRoundDoc (N4), killTreeOf, dọn thư mục tạm ----------
test("histRoundDoc: web chỉ có dấu 'không đọc được' (chữ rỗng) mà máy có chữ → dùng chữ máy; máy rỗng thì giữ dấu", () => {
  const lot = { lotNo: "", bidders: [{ name: "NT" }] };
  const old = { notifyNo: "K", final: true, lots: [lot], config: { text: "", unreadable: true, src: "không đọc được tệp HSMT" } };
  const fresh = { notifyNo: "K", final: true, lots: [lot], url: "u" };
  const doc = P.histRoundDoc(old, fresh, { text: "Xuất xứ G7", kvas: [] });
  assert.equal(doc.config.text, "Xuất xứ G7");
  const keep = P.histRoundDoc(old, fresh, { text: "", kvas: [] });
  assert.equal(keep.config.unreadable, true);
  // Web có chữ: máy không đè. Web chưa có config: máy dùng.
  assert.equal(P.histRoundDoc({ ...old, config: { text: "CHỮ WEB" } }, fresh, { text: "chữ máy" }).config.text, "CHỮ WEB");
  assert.equal(P.histRoundDoc({ ...old, config: undefined }, fresh, { text: "chữ máy" }).config.text, "chữ máy");
});

test("killTreeOf: Windows giết cả cây theo đúng pid của lượt này (taskkill /T /F), nơi khác giết tiến trình; không pid thì không chạy taskkill", () => {
  const log = [];
  const run = (c, a) => log.push([c, ...a]), killOne = () => log.push(["killOne"]);
  P.killTreeOf({ pid: 4321, isWin: true, run, killOne });
  assert.deepEqual(log, [["taskkill", "/pid", "4321", "/T", "/F"]]);
  log.length = 0; P.killTreeOf({ pid: 4321, isWin: false, run, killOne });
  assert.deepEqual(log, [["killOne"]]);
  log.length = 0; P.killTreeOf({ pid: 0, isWin: true, run, killOne });
  assert.deepEqual(log, [["killOne"]]);
});

test("ocrTextStoppable: kill dùng killTreeOf; ocr-pdf.js chạy trong thư mục tạm RIÊNG của lượt (TEMP/TMP/TMPDIR) và thư mục đó bị xoá sau khi xong / giết", () => {
  const b = fnSrc("ocrTextStoppable");
  assert.match(b, /const kill = \(\) => killTreeOf\(\{ pid: p\.pid, isWin: IS_WIN, run: \(c, a\) => cp\.spawnSync\(c, a, \{ windowsHide: true \}\), killOne: \(\) => p\.kill\(\) \}\);/);
  assert.match(b, /const ownTmp = fs\.mkdtempSync\(path\.join\(os\.tmpdir\(\), "genbid-ocrrun-"\)\);/);
  assert.match(b, /env: \{ \.\.\.process\.env, TEMP: ownTmp, TMP: ownTmp, TMPDIR: ownTmp \}/);
  assert.match(b, /finally \{ try \{ fs\.rmSync\(ownTmp, \{ recursive: true, force: true, maxRetries: 5, retryDelay: 300 \}\); \} catch \{\} \}/);
  assert.ok(b.indexOf("await reqRunStoppable") < b.indexOf("fs.rmSync(ownTmp"), "xoá SAU khi chạy / giết");
  assert.ok(!/readdirSync\(os\.tmpdir/.test(b), "không quét %TEMP% xoá thư mục của lượt khác");
});
