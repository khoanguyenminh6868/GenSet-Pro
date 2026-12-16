// Luật động cơ ở bước chấm (luat-dong-co-1512, Khoa 15/12/2026):
// (1) Tốc độ quay (`speedChecks`): HSMT "1500 v/p" / "≤ 1500 v/p" so với tốc độ nguồn của cấu hình ghi — dòng tổ máy, tờ hãng động cơ
//     ghi một tốc độ, Hz dòng + số cực đầu phát nguồn ghi (không suy từ Hz trơ); không nguồn nào → giữ như cũ.
// (2) Số xi lanh / tỉ số nén / bộ điều tốc mà không nguồn nào ghi (`noInfoChecks`) → không đạt; có thông tin (kể cả mâu thuẫn, NCC
//     ghi cả hai kiểu) → giữ luật cũ. Chạy lại lũy đẳng (`noInfoRelease`).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { speedReqOf, speedChecks, speedSources, SPEED_RULE, noInfoChecks, noInfoRelease, NOINFO_RULE, rankConfigs, sourceTextInfo } from "./config-bot.mjs";

const cfg = (extra = {}) => ({ engine: { model: "6BTA5.9-G2", make: "Cummins" }, alternator: { model: "UCI274C" }, suppliers: [{ supplierId: "x", n: 101 }], checks: [], ...extra });
const spReq = (requirement) => ({ item: "Tốc độ quay", code: "speed", part: "engine", level: "core", requirement, quote: requirement });
const row = (line, header = ["| Model | kVA | Engine | Speed (rpm) |"], extra = {}) => ({ supplierId: "x", n: 101, line, header, title: "", specs: [], ...extra });

test("speedReqOf: số trơ là số chính xác, ≤ / ≥, dấu nghìn, hai số / khoảng không chấm", () => {
  assert.deepEqual(speedReqOf("1500 v/p"), { op: "eq", x: 1500 });
  assert.deepEqual(speedReqOf("1.500 vòng/phút"), { op: "eq", x: 1500 });
  assert.deepEqual(speedReqOf("≤ 1500 vòng/phút"), { op: "le", x: 1500, strict: false });
  assert.deepEqual(speedReqOf("< 1500 rpm"), { op: "le", x: 1500, strict: true });
  assert.deepEqual(speedReqOf("Tối thiểu 1500 v/p"), { op: "ge", x: 1500, strict: false });
  for (const t of ["1500/1800 v/p", "khoảng 1500 v/p", "1500 v/p hoặc tương đương", "Nêu cụ thể", "50 Hz"]) assert.equal(speedReqOf(t), null, t);
});

test("tốc độ: dòng tổ máy ghi 1500 rpm ↔ HSMT 1500 v/p → đạt (code), check chưa rõ của agent bị thay", () => {
  const c = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", offered: "Nguồn chưa ghi", part: "engine" }] });
  speedChecks(c, [spReq("1500 v/p")], { row: row("| GS100 | 100 | 6BTA5.9-G2 | 1500 |") });
  const x = c.checks[0];
  assert.equal(x.status, "met"); assert.equal(x.rule, SPEED_RULE); assert.equal(x.speedTier, "row");
  assert.equal(x.offered, "1.500 v/p"); assert.equal(x.factSrc.supplierId, "x");
});

test("tốc độ: dòng 60 Hz ghi 1800 rpm ↔ HSMT ≤ 1500 v/p → KHÔNG ĐẠT, đè cả đạt của agent; cấu hình bị bỏ", () => {
  const c = cfg({ checks: [{ item: "Tốc độ quay", status: "met", offered: "1500 v/p", part: "engine", sourceQuote: "x" }] });
  const r = { requirements: [spReq("≤ 1500 v/p")], configs: [c] };
  speedChecks(c, r.requirements, { row: row("| GS100 | 100 | 6BTA5.9-G2 | 1800 rpm |") });
  assert.equal(c.checks[0].status, "not_met");
  assert.match(c.checks[0].note, /1\.800 v\/p.*không thoả/);
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.equal(r.dropped[0].fails[0].item, "Tốc độ quay");
});

test("tốc độ: dòng ghi hai tốc độ 1500 / 1800 ↔ HSMT 1500 → chưa rõ (nêu từng số); đạt của agent giữ (không phải 'mọi số trái')", () => {
  const line = row("| GS100 | 100 | 6BTA5.9-G2 | 1500rpm / 1800rpm |", ["| Model | kVA | Engine | Speed |"]);
  const c = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", offered: "", part: "engine" }] });
  speedChecks(c, [spReq("1500 v/p")], { row: line });
  assert.equal(c.checks[0].status, "unclear");
  assert.match(c.checks[0].note, /1\.500 v\/p.*1\.800 v\/p.*có số thoả, có số không/);
  const m = cfg({ checks: [{ item: "Tốc độ quay", status: "met", offered: "1500", part: "engine" }] });
  speedChecks(m, [spReq("1500 v/p")], { row: line });
  assert.equal(m.checks[0].status, "met"); assert.equal(m.checks[0].rule, undefined);
});

test("tốc độ: tờ hãng động cơ ghi MỘT tốc độ (dòng không ghi gì) → theo tờ; tờ hai tốc độ → không chấm", () => {
  const sheet = { speeds: [{ v: 1500, line: "| Rated speed | 1500 rpm |", supplierId: "cummins-engines", n: 1001 }] };
  const c = cfg();
  speedChecks(c, [spReq("1500 v/p")], { row: row("| GS100 | 100 | 6BTA5.9-G2 |", ["| Model | kVA | Engine |"]), sheet });
  assert.equal(c.checks[0].status, "met"); assert.equal(c.checks[0].speedTier, "sheet");
  const two = { speeds: [...sheet.speeds, { v: 1800, line: "| Rated speed | 1800 rpm |", supplierId: "cummins-engines", n: 1001 }] }, c2 = cfg();
  speedChecks(c2, [spReq("1500 v/p")], { row: row("| GS100 | 100 | 6BTA5.9-G2 |", ["| Model | kVA | Engine |"]), sheet: two });
  assert.equal(c2.checks.length, 0);
  // Dòng ghi 60 Hz mà tờ chỉ 1500: tờ không quyết (tần số khác) → không nguồn.
  const c3 = cfg();
  speedChecks(c3, [spReq("1500 v/p")], { row: row("| GS100 60Hz | 100 | 6BTA5.9-G2 |", ["| Model | kVA | Engine |"]), sheet });
  assert.equal(c3.checks.length, 0);
});

test("tốc độ: Hz + số cực nguồn ghi → n = 120 f / p; Hz trơ không quy ra v/p", () => {
  const poles = [{ key: "poles", value: 4, line: "| Poles | 4 |", supplierId: "stamford", n: 1001 }];
  const r60 = row("| GS100 | 100 | 6BTA5.9-G2 | 60Hz |", ["| Model | kVA | Engine | Freq |"]);
  const c = cfg();
  speedChecks(c, [spReq("≤ 1500 v/p")], { row: r60, poles });
  assert.equal(c.checks[0].status, "not_met"); assert.equal(c.checks[0].speedTier, "poles");
  assert.equal(c.checks[0].conversions[0].formula, "rpm_from_poles");
  // Nguồn số cực là của fact số cực (stamford [1001]), câu trích là dòng tổ máy (soát #1774: từng ghi NCC của dòng, nối hai chuỗi).
  assert.deepEqual(c.checks[0].poleSrc, { supplierId: "stamford", n: 1001, line: "| Poles | 4 |" });
  assert.equal(c.checks[0].sourceQuote, r60.line);
  assert.match(c.checks[0].note, /dòng tổ máy x \[101\] 60 Hz \+ đầu phát 4 cực \(stamford \[1001\]: "\| Poles \| 4 \|"\)/);
  const c2 = cfg();
  assert.deepEqual(speedSources(c2, { row: r60 }).list, []);
  speedChecks(c2, [spReq("≤ 1500 v/p")], { row: r60 });
  assert.equal(c2.checks.length, 0, "không số cực: giữ như cũ");
});

test("tốc độ: không nguồn nào → giữ check cũ (cần xác nhận); check của luật khác không đụng; chạy lại lũy đẳng", () => {
  const c = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", offered: "Nguồn chưa ghi", part: "engine" }] });
  speedChecks(c, [spReq("1500 v/p")], { row: row("| GS100 | 100 | 6BTA5.9-G2 |", ["| Model | kVA | Engine |"]) });
  assert.equal(c.checks[0].status, "unclear"); assert.equal(c.checks[0].rule, undefined);
  const other = cfg({ checks: [{ item: "Tốc độ quay", status: "met", byCode: true, rule: "to-hang-dong-co", part: "engine" }] });
  speedChecks(other, [spReq("≤ 1500 v/p")], { row: row("| GS100 | 100 | 6BTA5.9-G2 | 1800 rpm |") });
  assert.equal(other.checks[0].status, "met");
  const c2 = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", part: "engine" }] }), ctx = { row: row("| GS100 | 100 | 6BTA5.9-G2 | 1800 rpm |") };
  speedChecks(c2, [spReq("1500 v/p")], ctx);
  const once = JSON.stringify(c2.checks);
  speedChecks(c2, [spReq("1500 v/p")], ctx);
  assert.equal(JSON.stringify(c2.checks), once);
});

test("tốc độ: cấu hình internet (không dòng catalog): số agent ghi + câu trích nguồn có số đó kèm đơn vị", () => {
  const c = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", offered: "1800 rpm", sourceQuote: "Rated speed: 1,800 rpm", part: "engine" }] });
  speedChecks(c, [spReq("1500 v/p")], { row: null });
  assert.equal(c.checks[0].status, "not_met"); assert.equal(c.checks[0].speedTier, "check");
  // Câu trích code không tìm thấy nguyên văn (IB2600594596 C330D5 "| Engine Speed | 1500 rpm"): không là nguồn, giữ chưa rõ.
  const miss = cfg({ checks: [{ item: "Tốc độ quay", status: "unclear", offered: "1500 v/p", sourceQuote: "| Engine Speed | 1500 rpm", note: "Code chưa tìm thấy nguyên văn (câu trích nguồn, nguồn) nên chưa tính là đạt.", part: "engine" }] });
  speedChecks(miss, [spReq("1500 v/p")], { row: null });
  assert.equal(miss.checks[0].status, "unclear"); assert.equal(miss.checks[0].rule, undefined);
});

const cylReq = { item: "Số xi lanh", code: "cylinders", part: "engine", level: "core", requirement: "6 xi lanh thẳng hàng", quote: "6 xi lanh thẳng hàng" };
const comprReq = { item: "Tỷ số nén", code: "compression", part: "engine", level: "core", requirement: "≥ 17:1", quote: "Tỷ số nén ≥ 17:1" };
const govReq = { item: "Bộ điều tốc", code: "governor", part: "engine", level: "core", requirement: "Điện tử", quote: "Điều tốc điện tử" };

test("không thông tin: xi lanh / tỉ số nén / điều tốc không nguồn nào ghi → không đạt, cấu hình bị bỏ", () => {
  const c = cfg({ checks: [{ item: "Số xi lanh", status: "unclear", offered: "Nguồn chưa ghi", part: "engine" }, { item: "Tỷ số nén", status: "unclear", offered: "", part: "engine", byCode: true, rule: "ti-so-nen" }] });
  const r = { requirements: [cylReq, comprReq, govReq], configs: [c] };
  noInfoChecks(c, r.requirements, { facts: [], noText: true });
  assert.deepEqual(c.checks.map((x) => [x.item, x.status, x.rule]), [["Số xi lanh", "not_met", NOINFO_RULE], ["Tỷ số nén", "not_met", NOINFO_RULE], ["Bộ điều tốc", "not_met", NOINFO_RULE]]);
  assert.match(c.checks[0].note, /không nguồn nào của động cơ 6BTA5\.9-G2.*ghi số xi lanh: không đạt/);
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
});

test("không thông tin: có fact (kể cả số không đọc được) / bản chuẩn / câu trích / mâu thuẫn → giữ", () => {
  const keep = (ctx, check) => { const c = cfg({ checks: [{ item: "Số xi lanh", status: "unclear", part: "engine", ...check }] }); noInfoChecks(c, [cylReq], ctx); return c.checks[0].status; };
  assert.equal(keep({ facts: [{ key: "cyl", value: "6L", supplierId: "y", n: 2 }] }), "unclear");
  assert.equal(keep({ facts: [], row: { specs: [{ key: "cyl", value: "6" }] } }), "unclear");
  assert.equal(keep({ facts: [], std: { cylinders: [{ value: 6, ids: ["z"] }] } }), "unclear");
  assert.equal(keep({ facts: [], noText: true }, { sourceQuote: "| Cylinders | 6 |" }), "unclear");
  assert.equal(keep({ facts: [], noText: true }, { conflict: true }), "unclear");
  assert.equal(keep({ facts: [], noText: true }, { status: "met" }), "met");
  // Điều tốc: NCC ghi cả hai kiểu (fact có) hay hệ nhiên liệu common rail của đúng mã → có thông tin.
  const g = cfg({ checks: [{ item: "Bộ điều tốc", status: "confirm", govBoth: ["y"], part: "engine" }] });
  noInfoChecks(g, [govReq], { facts: [{ key: "gov", value: "Mechanical / Electronic", supplierId: "y", n: 2 }] });
  assert.equal(g.checks[0].status, "confirm");
  const s = cfg();
  noInfoChecks(s, [govReq], { facts: [], sheet: { attrs: { gov: [{ value: "Electronic", line: "| Governor | Electronic |" }] } } });
  assert.equal(s.checks.length, 0);
});

test("không thông tin: mức option giữ mức option (không làm bỏ cấu hình); chạy lại trả về check cũ rồi chấm lại", () => {
  const c = cfg({ checks: [{ item: "Số xi lanh", status: "unclear", offered: "Nguồn chưa ghi", note: "agent", part: "engine" }] });
  const r = { requirements: [{ ...cylReq, level: "option" }], configs: [c] };
  noInfoChecks(c, r.requirements, { facts: [], noText: true });
  assert.equal(c.checks[0].level, "option"); assert.equal(c.checks[0].status, "not_met");
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
  const back = noInfoRelease(c.checks);
  assert.deepEqual(back, [{ item: "Số xi lanh", status: "unclear", offered: "Nguồn chưa ghi", note: "agent", part: "engine" }]);
  const made = cfg();
  noInfoChecks(made, [govReq], { facts: [], noText: true });
  assert.equal(made.checks.length, 1);
  assert.deepEqual(noInfoRelease(made.checks), [], "check do luật tự thêm: gỡ hẳn");
});

// Soát #1774 (điều phối 15/12/2026 C1 (a) / C2): chữ nguồn chưa đọc thành số là CÓ thông tin. Dòng lấy nguyên văn từ tệp nguồn thật
// (tecgen-fujian n396 tờ một tổ máy, googol n129 ô gộp, mecca-power n5001 catalog khoảng trắng) đặt trong thư mục tạm.
const srcDir = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "nguon-chua-doc-"));
  const put = (f, lines) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), lines.join("\n")); };
  put("tecgen-fujian/396.md", ["| Engine Specification", "| Brand | FAWDE", "| Engine Model | 4DX21-45D-YFD10W", "| No. of cylinders | 4", "| Compression Ratio | 18:1", "| Governor | Electric"]);
  put("googol/129.md", ["| Speed Governing System | Electronic Governing", "| | Model OUTPUT | Q TA16V-EG2660D | Q TA20V-EG2950D | Q TA20V-EG3100D | Q TA20V-EG3200D | QTA20V-EG3330D"]);
  put("mecca-power/5001.md", ["    MC550YC       550       440  500   400    YC6T660-D31            YCT16660-G31   CN      6/L       16.35         ECU   3270*1410*1620  3730"]);
  put("genlitec/308.md", ["| Engine Model | 4TNV98-GGE", "| Compression Ratio | 18.9:1"]);
  return d;
};

test("nguồn chưa đọc: tờ tổ máy NCC khác, ô gộp có mã cách chữ, catalog khoảng trắng → có thông tin; mã gần giống không tính", () => {
  const d = srcDir();
  try {
    assert.deepEqual(sourceTextInfo("4DX21-45D-YFD10W", "compression", { sourcesDir: d }).map((h) => [h.file, h.line]), [["tecgen-fujian/396.md", 5]]);
    assert.equal(sourceTextInfo("QTA20V-EG2950D", "governor", { sourcesDir: d })[0].file, "googol/129.md");
    assert.equal(sourceTextInfo("YCT16660-G31", "governor", { sourcesDir: d })[0].file, "mecca-power/5001.md");
    assert.equal(sourceTextInfo("YCT16660-G31", "cylinders", { sourcesDir: d })[0].file, "mecca-power/5001.md");
    assert.deepEqual(sourceTextInfo("4TNV98", "compression", { sourcesDir: d }), [], "4TNV98-GGE là mã khác");
    assert.deepEqual(sourceTextInfo("QTA20V-EG3330", "governor", { sourcesDir: d }), [], "QTA20V-EG3330D là mã khác");
    // Check: giữ chưa rõ / cần xác nhận + tệp:dòng; chạy lại lũy đẳng; không tệp nào → không đạt như cũ.
    const c = cfg({ engine: { model: "4DX21-45D-YFD10W", make: "FAWDE" }, checks: [{ item: "Tỷ số nén", status: "unclear", offered: "", part: "engine" }] });
    noInfoChecks(c, [comprReq], { facts: [], sourcesDir: d });
    assert.equal(c.checks[0].status, "unclear");
    assert.match(c.checks[0].note, /chữ nguồn có: tecgen-fujian\/396\.md:5 "\| Compression Ratio \| 18:1"; cần xác nhận/);
    const once = JSON.stringify(c.checks);
    c.checks = noInfoRelease(c.checks); noInfoChecks(c, [comprReq], { facts: [], sourcesDir: d });
    assert.equal(JSON.stringify(c.checks), once);
    const k = cfg({ engine: { model: "HY4A140Z-D25" }, checks: [{ item: "Tỷ số nén", status: "confirm", rule: "ke-khai", part: "engine" }] });
    noInfoChecks(k, [comprReq], { facts: [], sourcesDir: d });
    assert.equal(k.checks[0].status, "not_met", "không tệp nào nhắc mã");
    const g = cfg({ engine: { model: "QTA16V-EG2660D" } });
    noInfoChecks(g, [govReq], { facts: [], sourcesDir: d });
    assert.deepEqual(g.checks.map((x) => [x.status, x.rule]), [["unclear", "nguon-chua-doc"]]);
    assert.deepEqual(noInfoRelease(g.checks), []);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

// tran-bo-nho-1774 (16/12/2026): chỉ mục là MỘT Buffer nối bản ép của mọi tệp (ngăn "\n"): mã không khớp vắt qua hai tệp, tệp nhắc mã
// nhiều lần đọc một lần, thứ tự tệp như duyệt thư mục.
test("nguồn chưa đọc: chỉ mục Buffer không khớp vắt qua hai tệp, mỗi tệp một lần, đúng thứ tự", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "nguon-chua-doc-buf-"));
  const put = (f, lines) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), lines.join("\n")); };
  try {
    // "ABCD" ở cuối a/1.md + "1234" ở đầu a/2.md: nối không ngăn sẽ ra ABCD1234.
    put("a/1.md", ["| Engine Model | XYZ ABCD"]);
    put("a/2.md", ["1234 | Compression Ratio | 17:1"]);
    put("b/1.md", ["| Engine Model | KL9-100", "| Compression Ratio | 16.5:1", "KL9-100 again", "KL9-100 | Compression Ratio | 16.5:1"]);
    put("c/1.md", ["| Engine Model | KL9-100", "| Governor | Electronic"]);
    assert.deepEqual(sourceTextInfo("ABCD1234", "compression", { sourcesDir: d }), []);
    assert.deepEqual(sourceTextInfo("KL9-100", "compression", { sourcesDir: d }).map((h) => [h.file, h.line]), [["b/1.md", 2], ["b/1.md", 4]]);
    assert.deepEqual(sourceTextInfo("KL9-100", "governor", { sourcesDir: d }).map((h) => [h.file, h.line]), [["c/1.md", 2]]);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
