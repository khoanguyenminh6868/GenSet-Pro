// Chương V gói cũ trong Sync: ngân sách có hiệu lực CẢ TRONG MỘT gói (điều phối 12/12/2026: một gói scan 102 trang giữ Sync 43 phút).
// Hàm thuần ở sync-pure.js, thử bằng ĐỒNG HỒ GIẢ (không chờ thật, không chạy OCR); "dây" trong genbid-sync.js kiểm bằng chữ của hàm.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
const body = (name) => {
  const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.ok(m, `không thấy hàm ${name}`);
  return SRC.slice(m.index, SRC.indexOf("\n}\n", m.index) + 3);
};

// Đồng hồ giả: sleep(ms) chỉ cộng giờ giả rồi nhả cho vòng lặp (không chờ thật).
const fake = () => { const c = { t: 0, sleeps: 0 }; c.now = () => c.t; c.sleep = (ms) => { c.t += ms; c.sleeps++; return Promise.resolve(); }; return c; };

test("reqStopWhy: hết giờ trước, rồi tới nhường, không thì rỗng", () => {
  assert.equal(P.reqStopWhy({ now: 10, until: 100 }), "");
  assert.equal(P.reqStopWhy({ now: 100, until: 100 }), "", "đúng mốc chưa quá giờ");
  assert.equal(P.reqStopWhy({ now: 101, until: 100 }), "hết giờ");
  assert.equal(P.reqStopWhy({ now: 10, until: 100, yieldNow: true }), "nhường");
  assert.equal(P.reqStopWhy({ now: 101, until: 100, yieldNow: true }), "hết giờ");
  assert.equal(P.reqStopWhy({ now: 1e12 }), "", "không có mốc giờ (Infinity)");
});

test("reqRunStoppable: gói đang đọc (OCR 43 phút) bị dừng đúng lúc hết ngân sách, giết tiến trình, không lấy kết quả", async () => {
  const c = fake(); let killed = 0;
  const r = await P.reqRunStoppable({ done: new Promise(() => {}), kill: () => killed++, now: c.now, sleep: c.sleep, until: 5 * 60e3 });
  assert.deepEqual(r, { stopped: "hết giờ" });
  assert.equal(killed, 1);
  assert.ok(c.t > 5 * 60e3 && c.t <= 5 * 60e3 + P.REQ_POLL_MS, `dừng ngay sau mốc giờ, không chờ 43 phút (giờ giả ${c.t})`);
});

test("reqRunStoppable: có Lấy tệp / Sync chờ thì dừng; chỉ hỏi mỗi REQ_YIELD_EVERY_MS, không dồn dập", async () => {
  const c = fake(); let killed = 0; const asked = [];
  const yieldIf = async () => { asked.push(c.t); return c.t >= 40e3; };
  const r = await P.reqRunStoppable({ done: new Promise(() => {}), kill: () => killed++, now: c.now, sleep: c.sleep, until: 5 * 60e3, yieldIf });
  assert.deepEqual(r, { stopped: "nhường" });
  assert.equal(killed, 1);
  assert.ok(c.t >= 40e3 && c.t < 60e3, `dừng trong vài giây sau khi việc chờ xuất hiện (giờ giả ${c.t})`);
  assert.ok(asked.length >= 2 && asked.every((t, i) => !i || t - asked[i - 1] >= P.REQ_YIELD_EVERY_MS), `hỏi thưa: ${asked}`);
});

test("reqRunStoppable: đọc xong trước hạn thì trả kết quả, không giết", async () => {
  const c = fake(); let killed = 0, n = 0;
  const done = new Promise((res) => { const iv = () => (++n >= 3 ? res("CHỮ") : Promise.resolve().then(iv)); iv(); });
  const sleep = (ms) => { c.t += ms; return new Promise((r) => setImmediate(r)); };
  const r = await P.reqRunStoppable({ done, kill: () => killed++, now: c.now, sleep, until: 5 * 60e3, yieldIf: async () => false });
  assert.deepEqual(r, { value: "CHỮ" });
  assert.equal(killed, 0);
});

test("reqReadEach: kiểm trước MỖI tệp; dừng giữa các tệp thì không đọc tệp còn lại và không trả chữ dở", async () => {
  const read = [];
  let calls = 0;
  const r = await P.reqReadEach(["a", "b", "c"], async (x) => { read.push(x); return "chữ " + x; }, async () => (++calls === 2 ? "hết giờ" : ""));
  assert.deepEqual(r, { stopped: "hết giờ" });
  assert.deepEqual(read, ["a"], "tệp b, c không đọc");
  // Tệp đang đọc báo dừng (giữa các trang OCR) cũng dừng cả gói.
  const r2 = await P.reqReadEach(["a", "b"], async (x) => (x === "a" ? { stopped: "nhường" } : "b"), async () => "");
  assert.deepEqual(r2, { stopped: "nhường" });
  // Không dừng: đủ chữ, đúng thứ tự.
  assert.deepEqual(await P.reqReadEach(["a", "b"], async (x) => x + "!", async () => ""), { texts: ["a!", "b!"] });
  assert.deepEqual(await P.reqReadEach(["a"], async (x) => x), { texts: ["a"] });
});

test("reqSlowMark: chỉ hết giờ + đã chạy đủ lâu mới ghi dấu 'quá lâu'; không đếm lỗi; quá 2 lần thì thôi và ghi lý do", () => {
  const S = (slow, o) => P.reqSlowMark(slow, "G1", { at: "t", ...o });
  // Nhường, hay hết giờ khi gói mới chạy vài giây (ngân sách chỉ còn chút ít): không dấu.
  assert.equal(S({}, { why: "nhường", ranMs: 600e3 }).mark, false);
  assert.equal(S({}, { why: "hết giờ", ranMs: 5e3 }).mark, false);
  assert.deepEqual(S({}, { why: "", ranMs: 600e3 }).slow, {});
  const in0 = {};
  const a = S(in0, { why: "hết giờ", ranMs: P.REQ_SLOW_MIN_MS });
  assert.equal(a.mark, true); assert.equal(a.slow.G1.n, 1); assert.match(a.slow.G1.why, /xếp cuối hàng/);
  assert.deepEqual(in0, {}, "không sửa bản gốc");
  const b = S(a.slow, { why: "hết giờ", ranMs: 300e3 });
  assert.equal(b.slow.G1.n, P.REQ_SLOW_MAX); assert.match(b.slow.G1.why, /thôi đọc gói này/);
  assert.equal(P.REQ_SLOW_MAX, 2);
  // Không phải lỗi đọc: reqFailTally không dính vào dấu này.
  assert.deepEqual(P.reqFailTally({}, []), { fails: {}, mark: [] });
});

const H = (key, o = {}) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA", url: "https://muasamcong.mof.gov.vn/x", lots: [], ...o });
test("reqFillTargets: gói 'quá lâu' xuống cuối hàng (dù mới nhất), n ≥ 2 thì bị bỏ; không có slow thì như cũ", () => {
  const bh = [H("A1"), H("A2"), H("A3")];
  const ids = (o) => P.reqFillTargets(bh, new Set(), {}, o).map((d) => d.notifyNo);
  assert.deepEqual(ids({}), ["A3", "A2", "A1"]);
  assert.deepEqual(ids({ slow: { A3: { n: 1 } } }), ["A2", "A1", "A3"]);
  assert.deepEqual(ids({ slow: { A3: { n: 1 } }, max: 2 }), ["A2", "A1"], "gói chậm không chiếm chỗ trước gói thường");
  assert.deepEqual(ids({ slow: { A3: { n: 2 } } }), ["A2", "A1"]);
  assert.deepEqual(ids({ slow: { A3: { n: 1 }, A2: { n: 1 } } }), ["A1", "A3", "A2"]);
});

test("histArchivePick: mặc định như cũ (tệp yêu cầu kỹ thuật trước, tối đa 6); focus: có sẵn Chương V / HSMT / yêu cầu kỹ thuật thì bỏ bản vẽ", () => {
  const files = ["x/BanVe_01.pdf", "x/Chương V - Yêu cầu kỹ thuật.pdf", "x/BanVe_02.pdf", "x/E-HSMT.docx", "x/MatBang.pdf"];
  // Cách chọn cũ (trước khi tách hàm).
  const legacy = (fs0) => [...fs0].sort((a, b) => (P.CFG_FILE_RE.test(path.basename(b)) ? 1 : 0) - (P.CFG_FILE_RE.test(path.basename(a)) ? 1 : 0)).slice(0, 6);
  assert.deepEqual(P.histArchivePick(files), legacy(files));
  assert.deepEqual(P.histArchivePick(files).slice(0, 2), ["x/Chương V - Yêu cầu kỹ thuật.pdf", "x/E-HSMT.docx"]);
  assert.deepEqual(P.histArchivePick(files, { focus: true }), ["x/Chương V - Yêu cầu kỹ thuật.pdf", "x/E-HSMT.docx"]);
  // Không có tệp nào là Chương V / HSMT: đọc như thường (không bỏ gì ngoài trần 6).
  const none = Array.from({ length: 8 }, (_, i) => `x/BanVe_${i}.pdf`);
  assert.deepEqual(P.histArchivePick(none, { focus: true }), none.slice(0, 6));
  assert.deepEqual(P.histArchivePick(none), none.slice(0, 6));
  assert.deepEqual(P.histArchivePick([], { focus: true }), []);
});

test("dây: tệp scan > 40 trang tìm Chương V trước bằng --find như lệnh specs, dùng chung hàm ocrResult với ocrText", () => {
  const spec = SRC.match(/SPECS_FIND = (\d+)/);
  assert.equal(Number(spec[1]), 40);
  assert.equal(P.REQ_SCAN_FIND, Number(spec[1]), "cùng ngưỡng với specs");
  const ro = body("histFileTextRo");
  assert.match(ro, /ocrTextStoppable\(plain, REQ_SCAN_FIND, ro, /);
  assert.match(ro, /histArchivePick\(files, \{ focus: true, wide \}\)/);
  assert.match(ro, /reqReadEach\([^\n]*ro\.check\)/);
  const st = body("ocrTextStoppable");
  assert.match(st, /"--find", String\(find\)/);
  assert.match(st, /reqRunStoppable\(\{ done, kill, now: Date\.now, sleep: [^\n]*until: ro\.until, yieldIf: ro\.yieldIf \}\)/);
  assert.match(st, /if \(res\.stopped\) \{[^\n]*return \{ stopped: res\.stopped \};/);
  assert.match(st, /return ocrResult\(r, f, t0, name\)/);
  // Lệnh specs / files: ocrText và fileText vẫn như cũ (spawnSync, không ngân sách).
  assert.match(body("ocrText"), /cp\.spawnSync\(process\.execPath, \[path\.join\(KIT, "ocr-pdf\.js"\), f, "--find", String\(find\)\]/);
  assert.match(body("ocrText"), /return ocrResult\(r, f, t0, name\)/);
  assert.match(body("fileText"), /return ocrText\(f, find, name\)/);
  assert.match(body("histFileText"), /histArchivePick\(files, \{ wide \}\)\.map\(/);
});

test("dây historyConfigRound / histReadConfig: gói dừng giữa chừng không ghi gì và không tính lỗi; dấu 'quá lâu' ở tệp riêng; kiểm giờ trước tệp và sau tải", () => {
  const h = body("historyConfigRound");
  assert.match(h, /const ro = list \? \{ until, yieldIf, check: async \(\) => reqStopWhy\(\{ now: Date\.now\(\), until, yieldNow: !!\(yieldIf && await yieldIf\(\)\) \}\) \} : null;/);
  assert.match(h, /histReadConfig\(ctx, page, d, ro\)/);
  const stopBlock = h.slice(h.indexOf("if (cfg?.stopped) {"), h.indexOf("if (!cfg) {"));
  assert.ok(stopBlock.length > 50 && h.indexOf("if (cfg?.stopped) {") < h.indexOf("if (!cfg) {"), "nhánh dừng phải trước nhánh 'chưa tải được tệp'");
  assert.ok(!/post\(|writeJson\(HISTCFG_FILE|outcomes\.push/.test(stopBlock), "dừng giữa chừng: không ghi bidhist / cache, không tính lỗi");
  assert.match(stopBlock, /reqSlowMark\(readJson\(REQSLOW_FILE, \{\}\), d\.notifyNo, \{ why: cfg\.stopped, ranMs: Date\.now\(\) - gStart, at: now\(\) \}\)/);
  assert.match(stopBlock, /writeJson\(REQSLOW_FILE, m\.slow\)/);
  assert.match(stopBlock, /if \(cfg\.stopped === "nhường"\) yielded = true;/);
  assert.match(stopBlock, /break;/);
  const r = body("histReadConfig");
  assert.match(r, /if \(ro\) \{ const w = await ro\.check\(\); if \(w\) return \{ stopped: w \}; \}/);
  assert.match(r, /if \(got\.length\) \{ const w = await ro\.check\(\); if \(w\) return \{ stopped: w \}; \}/);
  assert.match(r, /if \(r\.stopped\) return \{ stopped: r\.stopped \};/);
  assert.match(r, /reqReadEach\(got, \(x\) => histFileTextRo\(/);
  assert.match(r, /Math\.min\(30, Math\.ceil\(\(ro\.until - Date\.now\(\)\) \/ 60e3\)\)/);
  assert.match(body("reqBackfill"), /slow: readJson\(REQSLOW_FILE, \{\}\)/);
  assert.match(SRC, /const REQSLOW_FILE = path\.join\(ROOT, "\.genbid-reqslow\.json"\)/);
});
