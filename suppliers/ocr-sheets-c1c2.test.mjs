// Sửa sau soát #1483 (12/12/2026): C1 (model không đọc được thì cần thêm mã động cơ hoặc tiêu hao 100 % khớp trang), C2 (dấu cách
// giữa hai chữ số, khoảng hợp lý theo công suất), N1 (ô công suất "NA"), N2 (kiểu xếp xi lanh), N3 (chỉ ảnh cắt hàng), chốt kiểm.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { spawn } from "node:child_process";
import { judge, votesOf, winnerOf, gapped, rangeWhy, cellNums, rowsOf, keepRows, pngGray, TEMPLATES } from "./ocr-sheets.mjs";
import { gateOf, gateDir, baselineOf, makeOf } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower, row = (k) => T.blocks.flatMap((b) => b.rows).find((r) => r.key === k);
const sheet = (fields, extra = {}) => ({ fields, bad: {}, raw: {}, ...extra });
const web = { model: "KP-B375P", prime: "300/375", standby: "320/400", hz: "50", fuel: "82.1", engine: "6M21G400/5", title: "KP-B375P 50Hz 300kW Baudouin Engine 6M21G400/5" };
const base = { model: ["KP-B375P"], power: ["300/375", "320/400"], hz: ["50"], fuel: ["82.1"], engine: ["6M21G400/5"] };

test("C1: model unread + power + Hz is not enough; the engine code or the 100 % fuel must also match the page", () => {
  const noModel = { ...base, model: [null] };
  // Không có dấu hiệu thứ ba (tờ của máy khác cùng công suất, mã động cơ chưa đọc được): không nhận tờ.
  const j = judge(sheet({ ...noModel, engine: [null], fuel: ["75"] }), web);
  assert.match(j.reject, /mã động cơ và tiêu hao 100 % đều không khớp/);
  assert.deepEqual(j.keep, {});
  assert.match(judge(sheet({ ...noModel, engine: [null], fuel: [null] }), web).reject, /không khớp \/ không đọc được/);
  // Mã động cơ khớp (p268) hoặc chỉ khác ở chữ dễ lẫn 6 / 8 / B, G / GB, I / 1: nhận.
  assert.equal(judge(sheet({ ...noModel, fuel: [null] }), web).reject, undefined);
  assert.equal(judge(sheet({ ...noModel, engine: ["BM21GB400/5"], fuel: [null] }), web).reject, undefined);
  // Mất gạch nối KHÔNG phải chữ dễ lẫn (p106 "2206C-E13TAG3" đọc "2206CE13TAG3"): mã đọc được mà khác trang → loại.
  assert.match(judge(sheet({ ...noModel, engine: ["2206CE13TAG3"], fuel: [null] }), { ...web, engine: "2206C-E13TAG3" }).reject, /mã động cơ tờ "2206CE13TAG3" khác trang/);
  // Tiêu hao 100 % khớp (p249: mã động cơ chưa đọc): nhận, lý do ghi ở drop.model.
  const k = judge(sheet({ ...noModel, engine: [null] }), web);
  assert.equal(k.reject, undefined);
  assert.match(k.drop.model, /tiêu hao 100 % 82.1 L\/h khớp trang/);
});

test("C1 (soát #1494): a 100 % fuel equal by chance does not let in a sheet whose readable engine code differs from the page", () => {
  const noModel = { ...base, model: [null] };
  // Tờ máy khác cùng PRP + ESP + Hz, tiêu hao trùng tình cờ, mã động cơ đọc ra khác hẳn: không nhận tờ.
  const j = judge(sheet({ ...noModel, engine: ["6M16G350/5"] }), web);
  assert.match(j.reject, /mã động cơ tờ "6M16G350\/5" khác trang "6M21G400\/5"/);
  assert.deepEqual(j.keep, {});
  // Mã động cơ của trang lấy cả ở tiêu đề trang (p310: ô "Engine Model" của trang gõ "JJE493DB-02", tiêu đề và tờ "JE493DB-02").
  const p310 = { ...web, model: "KP-I25P", engine: "JJE493DB-02", fuel: "6.6", prime: "20/25", standby: "22/27.5", title: "KP-I25P 50Hz 20kW 25kVA  ISUZU Engine JE493DB-02 Diesel Generator Manufacturer" };
  const s = { ...base, model: ["KP-125P"], engine: ["JE493DB-02"], fuel: ["6.6"], power: ["20/25", "22/27.5"] };
  assert.equal(judge(sheet(s), p310).reject, undefined);
  assert.match(judge(sheet(s), p310).drop.model, /mã động cơ "JE493DB-02"/);
  // Không có tiêu đề thì cùng tờ đó bị loại (đó là lý do phải đọc tiêu đề: không loại oan tờ đúng máy).
  assert.match(judge(sheet(s), { ...p310, title: null }).reject, /khác trang/);
  // Model đọc được và đúng trang: mã động cơ khác chỉ bỏ ô (như trước), không loại tờ.
  assert.equal(judge(sheet({ ...base, engine: ["6M16G350/5"] }), web).reject, undefined);
});

test("C2: a read with a space between two digits never wins, and still counts against the other value", () => {
  const r = row("intake");
  assert.equal(gapped("22 2m3/min"), true);
  assert.equal(gapped("2640/ 3300"), false);
  // Ca âm bắt buộc: "22,2" đọc "22 2" ở mọi lượt → trống (trước đây khoá phiếu bỏ dấu cách: "222" nhận).
  assert.equal(winnerOf(votesOf(Array(6).fill("22 2 m3/min"), r), r), null);
  // Lẫn: 4 lượt đúng + 2 lượt có dấu cách → hai phiếu khác nhau có ≥ 2 lượt → trống.
  assert.equal(winnerOf(votesOf(["22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22 2 m3/min", "22 2 m3/min"], r), r), null);
  assert.equal(winnerOf(votesOf(["22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "222 m3/min", "22,2 m3/min"], r), r), "22,2 m3/min");
  // "8.5" mất dấu chấm thành "8 5": không nhận.
  assert.equal(winnerOf(votesOf(["8 5", "8 5", "8 5", "8 5", "8 5", "8 5"], row("startKw")), row("startKw")), null);
  // Mã Scania (spaced): dấu cách là của tờ.
  assert.equal(winnerOf(votesOf(Array(6).fill("DC13 071A 02-02"), row("engine")), row("engine")), "DC13 071A 02-02");
  // --rejudge: ô đã nhận từ các lượt có dấu cách giữa hai chữ số bị bỏ.
  const j = judge(sheet({ ...base, intake: ["22 2 m3/min"] }, { raw: { intake: [Array(6).fill("22 2 m3/min")] } }), web);
  assert.equal(j.keep.intake, undefined);
  assert.match(j.drop.intake, /dấu cách giữa hai chữ số/);
});

test("C2: values outside the per-kW range are left empty, not corrected (8.5 → 85 kW starting power)", () => {
  const p1144 = { ...base, power: ["1350/1687.5", "1500/1875"] }, w = { ...web, prime: "1350/1687.5", standby: "1500/1875" };
  assert.deepEqual(judge(sheet({ ...p1144, startKw: ["8.5"] }), w).keep.startKw, ["8.5"]);
  const j = judge(sheet({ ...p1144, startKw: ["85"] }), w);
  assert.equal(j.keep.startKw, undefined);
  assert.match(j.drop.startKw, /"85" ngoài khoảng hợp lý .* kW ở 1350 kW .*không sửa số/);
  // "22,2" phẩy thập phân đọc đúng là 22,2 m3/min; "222" (mất phẩy) ngoài khoảng ở 300 kW.
  assert.deepEqual(cellNums("22,2m³/min"), { nums: [22.2], unit: "m3/min" });
  assert.deepEqual(judge(sheet({ ...base, intake: ["22,2 m3/min"] }), web).keep.intake, ["22,2 m3/min"]);
  assert.equal(judge(sheet({ ...base, intake: ["222 m3/min"] }), web).keep.intake, undefined);
  // Đơn vị đổi chỉ để so khoảng: 370 L/S = 22,2 m3/min.
  assert.deepEqual(judge(sheet({ ...base, intake: ["370 L/S"] }), web).keep.intake, ["370 L/S"]);
  // Trường chưa đủ 5 tờ đã soát (dòng sạc: 2 tờ) → không có khoảng → trống.
  assert.match(judge(sheet({ ...base, chargeA: ["35"] }), web).drop.chargeA, /chưa đủ dữ liệu/);
  // Khoảng mỗi cột; một cột ngoài khoảng thì bỏ cả cặp (p106: 400 / 610 kg ở 320 kW).
  const k = judge(sheet({ ...base, power: ["320/400", "352/440"], weight: ["400", "610"] }), { ...web, prime: "320/400", standby: "352/440" });
  assert.equal(k.keep.weight, undefined);
  assert.equal(rangeWhy("10", T.ranges.backP, T.ranges.backP.cols[0], null) != null, true);
  // Mọi trường có khoảng thì khoảng hẹp hơn ×10 ở các trường bắt buộc của ca âm (đề, khí nạp).
  for (const k of ["startKw", "intake", "exhFlow", "battAh", "exhTemp", "oil"]) assert.ok(T.ranges[k].cols[0].hi / T.ranges[k].cols[0].lo < 10, k);
});

test("N1: a power cell printed NA is stored empty like N/A, and rowsOf skips it", () => {
  const w = { ...web, prime: "NA", standby: "2640/3300" };
  const j = judge(sheet({ ...base, power: ["NA", "2640/ 3300"] }), w);
  assert.equal(j.reject, undefined);
  assert.deepEqual(j.keep.power, [null, "2640/ 3300"]);
  assert.match(j.drop.power, /NA/);
  const rows = rowsOf(j.keep, "keypower");
  assert.ok(rows.includes("| Standby Power (ESP) (kW/kVA) | 2640/ 3300"));
  assert.ok(!rows.some((r) => /null|Prime Power/.test(r)));
});

test("N2: a cylinder arrangement contradicting the engine code or the cylinder count is left empty", () => {
  const mtu = { ...web, engine: "20V4000G84F" };
  assert.match(judge(sheet({ ...base, engine: ["20V4000G84F"], layout: ["Vertical in-line"], cyl: ["20"] }), mtu).drop.layout, /máy chữ V/);
  assert.match(judge(sheet({ ...base, layout: ["In line"], cyl: ["12"] }), web).drop.layout, /12 xi lanh/);
  assert.match(judge(sheet({ ...base, layout: ["V-type"], cyl: ["5"] }), web).drop.layout, /lẻ/);
  assert.deepEqual(judge(sheet({ ...base, layout: ["In line"], cyl: ["6"] }), web).keep.layout, ["In line"]);
  assert.deepEqual(judge(sheet({ ...base, layout: ["90° V Type"], cyl: ["8"] }), web).keep.layout, ["90° V Type"]);
  assert.deepEqual(judge(sheet({ ...base, layout: ["Vertical"], cyl: ["12"] }), web).keep.layout, ["Vertical"]);
});

test("N3: only one PNG per read cell (its whole table row) is kept for checking, never a page or block image", () => {
  const im = { w: 2480, h: 3508, d: new Uint8Array(2480 * 3508).fill(239) }, dir = fs.mkdtempSync(path.join(os.tmpdir(), "keep-"));
  try {
    keepRows({ 1: im, 2: im }, { boxes: { startKw: [[1, 1900, 1200, 2300, 1260]], weight: [[1, 1500, 2600, 1800, 2660], [1, 1900, 2600, 2300, 2660]] }, grid: {} }, T, dir);
    const files = fs.readdirSync(dir).sort();
    assert.equal(files.length, 3);
    for (const f of files) assert.match(f, /^\w+-c\d-p\d-x\d+-y\d+\.png$/);
    const png = fs.readFileSync(path.join(dir, files[0]));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(png.readUInt32BE(20) < 120); // cao một hàng (ô ± 12 điểm ảnh), không phải trang
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  assert.equal(pngGray({ w: 2, h: 1, d: new Uint8Array([0, 255]) }).readUInt32BE(16), 2);
  const src = fs.readFileSync(new URL("./ocr-sheets.mjs", import.meta.url), "utf8"), wf = fs.readFileSync(new URL("../.github/workflows/sheets-ocr.yml", import.meta.url), "utf8");
  assert.doesNotMatch(src, /"-png"/); // không còn cắt khối / đoạn chữ bằng pdftoppm
  assert.match(wf, /ocr-sheets-gate\.mjs/);
  assert.match(wf, /! -regex/); // nhánh tạm chỉ nhận ảnh cắt hàng
});

// Bản ghi giả cho chốt kiểm (máy 100 kW: nhóm 50–300 kW).
const BOX = [1, 1, 1, 2, 2];
const rec = (id, { reject, eye = [], make = "BAUDOUIN", keep = {}, bad = {}, labels = [], pending = {}, prime = "100/125" } = {}) => ({
  id, web: { title: `KP 50Hz ${make} Engine X`, prime },
  sheet: { bad, raw: { model: [["KP-X"]] }, boxes: { model: [BOX], power: [BOX, BOX], startKw: [BOX], oil: [BOX], coolant: [BOX], weight: [BOX, BOX], chargeA: [BOX] }, grid: { 1: { labels } } },
  judge: { reject, eye, drop: {}, pending, keep: reject ? {} : { power: [prime, null], startKw: ["3"], oil: ["10L"], coolant: ["9L"], weight: ["900", "1200"], ...keep } },
});
const base4 = baselineOf([rec("p9"), rec("p8", { make: "CUMMINS" }), rec("p7", { make: "PERKINS" }), rec("p6", { make: "YUCHAI" })], T);

test("checkpoint: review list (eye, rejected model, every coolant / open-weight cell, pending fields, random sheets, C2 cells)", () => {
  const recs = [rec("p1", { pending: { chargeA: ["35"] } }), rec("p2", { make: "CUMMINS", eye: ["prime"] }), rec("p3", { make: "PERKINS" }), rec("p4", { make: "YUCHAI" }), rec("p5", { reject: "tờ ghi model khác" })];
  assert.deepEqual(base4.groups.oil, { "50-300": [4, 4, 4, 4] }); // [đọc, có in, tờ có hàng, tờ]
  const g = gateOf(recs, T, null, base4, "42"), has = (id, key, col, re) => g.review.some((c) => c.id === id && c.key === key && c.col === col && re.test(c.why));
  assert.ok(has("p2", "power", 1, /eye/));
  assert.ok(has("p5", "model", 1, /loại/));
  // Mọi ô nước làm mát và khối lượng bản trần của mọi tờ nhận (không phải ngẫu nhiên), không lấy khối lượng bản có vỏ.
  for (const id of ["p1", "p2", "p3", "p4"]) assert.ok(g.review.some((c) => c.id === id && c.key === "coolant") && g.review.some((c) => c.id === id && c.key === "weight" && c.col === 1), id);
  // Trường chưa có khoảng: giá trị đủ phiếu (judge.pending) vào danh sách soát.
  assert.ok(g.review.some((c) => c.id === "p1" && c.key === "chargeA" && c.value === "35" && /chưa có khoảng/.test(c.why)));
  const full = [...new Set(g.review.filter((c) => /ngẫu nhiên: đủ ô/.test(c.why)).map((c) => c.id))];
  assert.equal(full.length, 3);
  assert.equal(new Set(full.map((id) => makeOf(recs.find((r) => r.id === id)))).size, 3);
  assert.deepEqual(gateOf(recs, T, null, base4, "42").review, g.review); // cùng hạt → cùng danh sách
  assert.ok(g.stop.some((s) => /bị loại 1 \/ 5/.test(s))); // 1 / 5 > 10 %
});

test("checkpoint stop rules: fill measured on cells the sheet prints, expected per power group, stop only with ≥ 15 printed cells", () => {
  const many = (n, o = {}) => Array.from({ length: n }, (_, i) => rec(`p${100 + i}`, { make: ["BAUDOUIN", "CUMMINS", "PERKINS", "YUCHAI"][i % 4], ...o }));
  assert.deepEqual(gateOf(many(20), T, null, base4, "1").stop, []);
  // Dầu không đọc được ở 20 ô có in (kỳ vọng 20): dừng. 10 ô: điều kiện cả lượt chỉ cảnh báo, nhưng nhóm 50–300 kW in ở 10 ≥ 8
  // tờ mà mất 100 % kỳ vọng nhóm → dừng theo nhóm (soát lần 3 #1494 S2). 7 ô (7 tờ < 8): chỉ cảnh báo.
  const noOil = (rs) => rs.map((r) => ({ ...r, judge: { ...r.judge, keep: { ...r.judge.keep, oil: undefined } } }));
  const g20 = gateOf(noOil(many(20)), T, null, base4, "1");
  assert.ok(g20.stop.some((s) => /trường oil đọc 0 \/ 20 ô có in/.test(s)));
  assert.equal(g20.fill.oil.verdict, "dừng");
  const g10 = gateOf(noOil(many(10)), T, null, base4, "1");
  assert.ok(g10.stop.some((s) => /trường oil nhóm 50–300 kW: in ở 10 tờ/.test(s)));
  assert.ok(g10.warn.some((s) => /oil .*chỉ cảnh báo/.test(s)));
  const g7 = gateOf(noOil(many(7)), T, null, base4, "1");
  assert.ok(!g7.stop.some((s) => /oil/.test(s)));
  assert.ok(g7.warn.some((s) => /oil .*chỉ cảnh báo/.test(s)));
  // Tờ ghi TBD / không có hàng: không phải ô có in → không tính vào mẫu số.
  const tbd = noOil(many(20, { bad: { oil: "tờ ghi TBD" } }));
  assert.equal(gateOf(tbd, T, null, base4, "1").fill.oil.n, 0);
  assert.ok(!gateOf(tbd, T, null, base4, "1").stop.some((s) => /oil/.test(s)));
  // Nhóm công suất khác không có mốc của trường: ô không tính (không có kỳ vọng).
  assert.equal(gateOf(noOil(many(20, { prime: "20/25" })), T, null, base4, "1").fill.oil.n, 0);
  // Mức kỳ vọng theo nhóm: nhóm có mốc 50 % thì 20 ô đọc 6 (thiếu 4 < max(5, 3σ = 6.7)) không dừng.
  const half = { ...base4, groups: { ...base4.groups, oil: { "50-300": [5, 10] } } }, six = many(20).map((r, i) => (i < 6 ? r : noOil([r])[0]));
  assert.ok(!gateOf(six, T, null, half, "1").stop.some((s) => /oil/.test(s)));
  // ≥ 3 tờ không thấy nhãn cốt lõi; nhãn lạ trên ≥ 2 tờ; lượt dừng vì 403; hãng mới → tờ đầu tiên đủ ô.
  const ok4 = many(4), lost = ok4.map((r) => ({ ...r, sheet: { ...r.sheet, bad: { power: "không thấy nhãn (X)" } } }));
  assert.ok(gateOf(lost, T, null, { ...base4, core: ["power"] }, "1").stop.some((s) => /không thấy nhãn/.test(s)));
  const odd = ok4.map((r) => ({ ...r, sheet: { ...r.sheet, grid: { 1: { labels: ["Turbo boost pressure"] } } } }));
  assert.ok(gateOf(odd, T, null, base4, "1").stop.some((s) => /nhãn lạ "turboboostpressure"/.test(s)));
  assert.ok(gateOf(ok4, T, { stop: "403 ở https://x" }, base4, "1").stop.some((s) => /403/.test(s)));
  const nm = gateOf([...ok4, rec("p10", { make: "DOOSAN" })], T, null, base4, "1");
  assert.deepEqual(nm.newMakes, ["DOOSAN"]);
  assert.ok(nm.review.some((c) => c.id === "p10" && /hãng mới/.test(c.why)));
});

test("G1 (soát #1494): a run that fails midway still gets its read sheets checkpointed", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gate-")), T2 = { ...T, gate: { ...base4, sheets: ["p9"] } };
  try {
    // Lượt trước đã chốt p1; lượt này đọc xong p2, p3 rồi lỗi (hết giờ fetch): _status.json còn là bản cũ đã chốt.
    for (const id of ["p1", "p2", "p3", "p9"]) fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(rec(id, { make: { p2: "CUMMINS", p3: "PERKINS" }[id] ?? "BAUDOUIN" })));
    fs.writeFileSync(path.join(dir, "_gate-100.json"), JSON.stringify({ ids: ["p1"] }));
    fs.writeFileSync(path.join(dir, "_status.json"), JSON.stringify({ done: ["p1"], failed: [], stop: null, gated: "100" }));
    const g = gateDir(dir, T2, "200");
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "_gate-200.json"), "utf8")).ids, ["p2", "p3"]);
    assert.ok(g.review.some((c) => c.id === "p2") && g.review.some((c) => c.id === "p3"));
    assert.ok(!g.review.some((c) => c.id === "p1" || c.id === "p9")); // đã chốt / tờ của mốc
    assert.ok(fs.existsSync(path.join(dir, "_cho-soat.json")));
    assert.equal(gateDir(dir, T2, "300"), null); // không còn tờ chưa chốt
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  // ocr-sheets-run ghi _status.json cả khi lỗi giữa chừng (máy chủ giả cắt kết nối khi tải trang máy).
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "run-")), server = http.createServer((q, s) => {
    if (q.url === "/sitemap.xml") { s.end(`<urlset><url><loc>http://127.0.0.1:${server.address().port}/kp-x_p1.html</loc></url></urlset>`); return; }
    q.socket.destroy();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    fs.writeFileSync(path.join(out, "queue.txt"), "p1\n");
    fs.writeFileSync(path.join(out, "_status.json"), JSON.stringify({ done: ["p0"], gated: "100" }));
    const code = await new Promise((res) => {
      const p = spawn(process.execPath, [fileURLToPath(new URL("./ocr-sheets-run.mjs", import.meta.url)), "--ncc", "keypower", "--queue", path.join(out, "queue.txt"), "--out", out, "--delay", "0"], { env: { ...process.env, OCR_SITE_BASE: `http://127.0.0.1:${server.address().port}`, OCR_NET_WAITS: "0.01,0.01,0.01,0.01" }, stdio: "ignore" });
      p.on("exit", res);
    });
    assert.notEqual(code, 0);
    const st = JSON.parse(fs.readFileSync(path.join(out, "_status.json"), "utf8"));
    assert.equal(st.gated, undefined);
    assert.ok(st.error);
  } finally { server.close(); fs.rmSync(out, { recursive: true, force: true }); }
});

test("the Keypower template carries the checkpoint baseline built from the 48 sheets", () => {
  assert.equal(T.gate.makes.length, 17);
  assert.equal(T.gate.sheets.length, 48);
  assert.deepEqual(T.gate.groups.oil, { "50-300": [10, 11, 11, 11], gt300: [14, 14, 14, 14], le50: [9, 20, 22, 22] });
  // Soát lần 2 #1494 N1: nước làm mát ≤ 50 kW có hàng trên 19 / 22 tờ (≥ 80 %) → 3 tờ mất nhãn tính là ô có in không đọc được.
  assert.deepEqual(T.gate.groups.coolant.le50, [4, 14, 19, 22]);
  assert.ok(T.gate.core.includes("model"));
});

