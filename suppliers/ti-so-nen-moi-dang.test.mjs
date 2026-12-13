// Tỉ số nén theo MỌI dạng yêu cầu ở bước chấm (Khoa 13/12/2026: "Lúc gợi ý cấu hình, nếu không thỏa yêu cầu tỉ số nén phải đánh
// là không đạt"). Luật: comprReqOf / comprReqOfRun / comprChecks (config-bot.mjs) + comprFit / comprVerdictOf (web/spec-std.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { comprLines, comprReqOf, comprReqOfRun, comprReqText, comprChecks, makerSheetChecks, sizesOf, hintsOf } from "./config-bot.mjs";
const STD = globalThis.GenbidSpecStd; // config-bot.mjs nạp web/spec-std.js

const reqOf = (t) => comprReqOf(comprLines(t));
const strip = (q) => q && Object.fromEntries(Object.entries(q).filter(([k]) => k !== "line" && k !== "lines"));

test("comprReqOf: mọi dạng yêu cầu (dòng HSMT thật)", () => {
  assert.deepEqual(strip(reqOf("Tỉ số nén | 14 : 01")), { kind: "exact", x: 14 });
  assert.deepEqual(strip(reqOf("Tỷ số nén | ≥ 17:1")), { kind: "min", lo: 17, strict: false });
  assert.deepEqual(strip(reqOf("Tỷ số nén: > 17,5:1")), { kind: "min", lo: 17.5, strict: true });
  assert.deepEqual(strip(reqOf("Tỷ số nén: tối thiểu 16:1")), { kind: "min", lo: 16, strict: false });
  assert.deepEqual(strip(reqOf("Tỷ số nén: 17,1:1 hoặc tốt hơn")), { kind: "min", lo: 17.1, strict: false });
  assert.deepEqual(strip(reqOf("Tỷ số nén: ≤ 18:1")), { kind: "max", hi: 18, strict: false });
  assert.deepEqual(strip(reqOf("Tỷ số nén: < 18:1")), { kind: "max", hi: 18, strict: true });
  assert.deepEqual(strip(reqOf("Tỷ số nén: 16 - 18:1")), { kind: "band", lo: 16, hi: 18 });
  assert.deepEqual(strip(reqOf("Tỷ số nén: ≥ 13:1 và ≤ 18:1")), { kind: "band", lo: 13, hi: 18 });
  assert.deepEqual(strip(reqOf("Tỷ số nén: 17 ± 0,5 : 1")), { kind: "band", lo: 16.5, hi: 17.5 });
  // Không chấm: khoảng không rõ hai đầu, tham khảo / tương đương, hai yêu cầu khác nhau, không ghi số.
  assert.equal(reqOf("Tỷ số nén: khoảng 17:1"), null);
  assert.equal(reqOf("Động cơ tham khảo: tỷ số nén 16:1"), null);
  assert.equal(reqOf("- Tỉ số nén: 17,5:1\n- Tỉ số nén: 17,3:1"), null);
  assert.equal(reqOf("Tỷ số nén: nêu cụ thể"), null);
  // Hai dòng cùng một yêu cầu: một yêu cầu, giữ cả hai dòng.
  const two = reqOf("5 | Tỷ số nén | ≥ 14:1 | CTCB\n| + Đạt: Tỷ số nén ≥ 14:1");
  assert.deepEqual([two.kind, two.lo, two.lines.length], ["min", 14, 2]);
  assert.deepEqual(["exact", "min", "max", "band"].map((k) => comprReqText({ exact: { kind: k, x: 14 }, min: { kind: k, lo: 17.5, strict: true }, max: { kind: k, hi: 18 }, band: { kind: k, lo: 16, hi: 18 } }[k])), ["14:1", "> 17,5:1", "≤ 18:1", "16–18:1"]);
});

test("comprFit / comprVerdictOf (web/spec-std.js): biên bằng ngưỡng đến độ làm tròn", () => {
  const fit = STD.comprFit;
  assert.equal(fit(16, { kind: "min", lo: 17 }), false);
  assert.equal(fit(17, { kind: "min", lo: 17 }), true);
  assert.equal(fit(17.0, { kind: "min", lo: 17, strict: true }), null);
  assert.equal(fit(17.3, { kind: "min", lo: 17, strict: true }), true);
  assert.equal(fit(18.5, { kind: "max", hi: 18 }), false);
  assert.equal(fit(17.9, { kind: "band", lo: 16, hi: 18 }), true);
  assert.equal(fit(15.5, { kind: "band", lo: 16, hi: 18 }), false);
  assert.equal(fit(14.1, { kind: "exact", x: 14 }), true);
  assert.equal(fit(null, { kind: "min", lo: 17 }), null);
  const v = STD.comprVerdictOf, q = { kind: "min", lo: 17 };
  assert.deepEqual([v([], q), v([16, 15.5], q), v([18, 17.5], q), v([16, 18], q), v([16, null], q)], ["none", "not_met", "met", "unclear", "unclear"]);
});

const F = (value, supplierId, sheet = false, n = 101) => ({ key: "compr", value, supplierId, n, line: `| Compression ratio | ${value}`, ...(sheet ? { sheet: true } : {}) });
const cfg = (checks = []) => ({ rank: 1, engine: { model: "6BTAA5.9-G2" }, alternator: { model: "UCI274C" }, checks });
const R = (requirement, quote, extra = {}) => ({ code: "compression", item: "Tỷ số nén", requirement, quote, part: "engine", level: "core", ...extra });
const AI = (status, offered = "", sourceQuote = "") => ({ item: "Tỷ số nén", part: "engine", status, offered, sourceQuote });
const run = (text, facts, checks = [], reqs = null) => {
  const comprReq = reqOf(text);
  return comprChecks(cfg(checks), reqs || [R(comprReqText(comprReq), text)], facts, { comprReq }).checks[0];
};

test("comprChecks: mọi nguồn ngoài yêu cầu → không đạt (core), kể cả agent ghi đạt / chưa rõ; mỗi dạng yêu cầu", () => {
  const cases = [
    ["Tỷ số nén: ≥ 17:1", ["16.5:1", "16.5:1"]],
    ["Tỷ số nén: > 17:1", ["17:1", "16.0:1"].slice(1)],
    ["Tỷ số nén: ≤ 16:1", ["17.3:1"]],
    ["Tỷ số nén: < 16:1", ["17.3:1", "18:1"]],
    ["Tỷ số nén: 16 - 17:1", ["17.5:1", "15:1"]],
    ["Tỷ số nén: 17 ± 0,5 : 1", ["18.5:1"]],
    ["Tỉ số nén | 14 : 01", ["13.6:1", "16:1"]],
  ];
  for (const [text, vals] of cases) for (const prev of [[], [AI("met", vals[0])], [AI("unclear")]]) {
    const x = run(text, vals.map((v, i) => F(v, `ncc${i}`)), prev);
    assert.deepEqual([x.status, x.level, x.byCode, x.rule], ["not_met", "core", true, "ti-so-nen"], `${text} ${vals} ${prev[0]?.status}`);
    for (const v of vals) assert.ok(x.note.includes(v), x.note);
  }
});

test("comprChecks: có nguồn thoả và nguồn không → chưa rõ, nêu đủ các số; không nguồn → chưa rõ, check agent giữ", () => {
  const x = run("Tỷ số nén: ≥ 17:1", [F("16.5:1", "a"), F("17.3:1", "b")], [AI("met", "17.3:1")]);
  assert.equal(x.status, "unclear");
  assert.match(x.note, /16\.5:1 \(a\); 17\.3:1 \(b\)/);
  // Số không đọc được cạnh số ngoài yêu cầu: không nói được "mọi nguồn".
  assert.equal(run("Tỷ số nén: ≥ 17:1", [F("16.5:1", "a"), F("16.5–17.5:1", "b")]).status, "unclear");
  // Không nguồn nào ghi: chưa có check thì code ghi chưa rõ; check của agent giữ nguyên.
  assert.equal(run("Tỷ số nén: ≥ 17:1", []).status, "unclear");
  assert.equal(run("Tỷ số nén: ≥ 17:1", [], [AI("met", "")]).status, "met");
  // Cấu hình internet (động cơ không có fact): số agent ghi, chỉ khi câu trích nguồn ghi số đó.
  assert.equal(run("Tỷ số nén: ≥ 17:1", [], [AI("met", "16.5:1", "Compression ratio 16.5:1")]).status, "not_met");
  assert.equal(run("Tỷ số nén: ≥ 17:1", [], [AI("met", "16.5:1", "Bore x stroke 102 x 120")]).status, "met");
  // Mọi số thoả: chỉ ghi khi chưa có check; check agent giữ.
  assert.equal(run("Tỷ số nén: ≥ 17:1", [F("17.3:1", "a")]).status, "met");
  assert.equal(run("Tỷ số nén: ≥ 17:1", [F("17.3:1", "a")], [AI("unclear")]).status, "unclear");
});

test("comprChecks: giữ check tờ hãng / luật khác / biến thể; lũy đẳng; không yêu cầu của code thì cách cũ", () => {
  assert.equal(run("Tỷ số nén: ≥ 17:1", [F("16.5:1", "a")], [{ ...AI("met"), byCode: true, rule: "to-hang" }]).status, "met");
  assert.equal(run("Tỷ số nén: ≥ 17:1", [F("16.5:1", "a")], [{ ...AI("met"), version: "x" }]).status, "met");
  // Chạy lại trên kết quả của chính luật: cùng kết quả; dữ liệu đổi thì theo dữ liệu mới.
  const comprReq = reqOf("Tỷ số nén: ≥ 17:1"), reqs = [R("≥ 17:1", "Tỷ số nén: ≥ 17:1")];
  const c = comprChecks(cfg(), reqs, [F("16.5:1", "a")], { comprReq });
  const once = JSON.stringify(c.checks);
  comprChecks(c, reqs, [F("16.5:1", "a")], { comprReq });
  assert.equal(JSON.stringify(c.checks), once);
  comprChecks(c, reqs, [F("17.5:1", "a")], { comprReq });
  assert.equal(c.checks[0].status, "met");
  // Không có comprReq (gói nhiều cỡ không gắn được cỡ): cách cũ, ≥ không chấm.
  assert.equal(comprChecks(cfg([AI("unclear")]), reqs, [F("16.5:1", "a")], { hsmtCompr: { compr: 17, comprExact: false } }).checks[0].status, "unclear");
  // Yêu cầu do code tự thêm (comprAuto) vẫn được chấm; yêu cầu byCode khác thì không.
  assert.equal(comprChecks(cfg(), [{ ...reqs[0], byCode: true, comprAuto: true }], [F("16.5:1", "a")], { comprReq }).checks[0].status, "not_met");
  assert.equal(comprChecks(cfg(), [{ ...reqs[0], byCode: true }], [F("16.5:1", "a")], { comprReq }).checks.length, 0);
  // Tờ hãng chấm yêu cầu code tự thêm như yêu cầu của agent.
  const ms = makerSheetChecks(cfg([AI("unclear")]), [{ ...reqs[0], byCode: true, comprAuto: true }], { engine: [F("16:1", "maker", true, 1001), F("17.5:1", "ncc")] }).checks[0];
  assert.deepEqual([ms.status, ms.rule], ["not_met", "to-hang"]);
});

test("hintsOf: comprReq chỉ cho ≥ / ≤ / khoảng (phương án bước chọn ứng viên); số trơ giữ compr / comprExact", () => {
  assert.deepEqual([hintsOf("Tỷ số nén: ≥ 17:1").comprReq?.kind, hintsOf("Tỷ số nén: ≥ 17:1").comprReq?.lo], ["min", 17]);
  assert.equal(hintsOf("Tỉ số nén | 14 : 01").comprReq, undefined);
  assert.equal(hintsOf("Tỉ số nén | 14 : 01").comprExact, true);
  assert.equal(hintsOf("Không nói gì").comprReq, undefined);
});

test("comprReqOfRun: gói nhiều cỡ chỉ lấy dòng gắn được với đúng cỡ", () => {
  const t = "Yêu cầu kỹ thuật\nMáy 15 kVA: Tỷ số nén ≥ 20:1\nMáy 500 kVA: Tỷ số nén ≥ 15:1\nTỷ số nén chung: ≥ 14:1", sizes = sizesOf([t]);
  const a = comprReqOfRun(t, { size: sizes[0], sizes }), b = comprReqOfRun(t, { size: sizes[1], sizes });
  assert.deepEqual([a.req?.kind, a.req?.lo, b.req?.kind, b.req?.lo], ["min", 20, "min", 15]);
  assert.ok(a.unsized.some((l) => /chung/.test(l)));
  // Một cỡ: cả HSMT.
  assert.equal(comprReqOfRun("Tỷ số nén: ≤ 18:1").req.hi, 18);
});
