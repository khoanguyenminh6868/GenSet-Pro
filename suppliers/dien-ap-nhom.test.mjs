// node --test suppliers/*.test.mjs — nhóm điện áp cố định ở bước chọn (dien-ap-nhom, Khoa duyệt 15/12/2026, câu C1 của
// cau-hoi/dien-ap-sua.md nhánh dieu-phoi): {380, 400, 415} V một nhóm, {220, 230, 240} V một nhóm, 440 V riêng; điện áp khác
// (127/220, 480, 6,3 / 6,6 kV…) chỉ khớp đúng số. Thay dung sai "lệch ≤ 10 %" (không bắc cầu: 400 ↔ 440 khớp mà 380 ↔ 440 lệch).
import test from "node:test";
import assert from "node:assert/strict";
import { voltNeedOf, rowVoltsOf, voltFitOf, voltChecks, rowPhaseOf } from "./config-bot.mjs";

const fit = (need, u) => voltFitOf(need, rowVoltsOf(u), rowPhaseOf(u)?.phase ?? null)?.fit ?? null;
const v3 = (...volts) => ({ phase: 3, volts }), v1 = (...volts) => ({ phase: 1, volts });
const row = (value, extra = {}) => ({ specs: [{ key: "voltage", value }], ...extra });

test("nhóm {380, 400, 415}: mọi cặp trong nhóm khớp, hai chiều", () => {
  for (const h of [380, 400, 415]) for (const r of ["380V", "400V", "415V", "220/380V", "230/400V", "240/415V"]) assert.equal(fit(v3(h), row(r)), "match", `${h} ↔ ${r}`);
  // Ca biên 380 ↔ 415 (lệch 9,2 %, trước khớp nhờ 10 %; nay khớp vì cùng nhóm)
  assert.equal(fit(v3(380), row("415V")), "match");
  assert.equal(fit(v3(415), row("380V")), "match");
});

test("416 V cùng nhóm {380, 400, 415} (Khoa duyệt 15/12/2026, sua-nho-1512-3 mục 4); 416 ↔ 440 / 480 vẫn lệch", () => {
  for (const h of [380, 400, 415, 416]) for (const r of ["416V", "240/416V", "380V", "400/230V", "415V"]) assert.equal(fit(v3(h), row(r)), "match", `${h} ↔ ${r}`);
  assert.equal(fit(v3(416), row("440V")), "off");
  assert.equal(fit(v3(440), row("416V")), "off");
  assert.equal(fit(v3(480), row("240/416V")), "off");
  assert.equal(fit(v3(440), row("400-416V")), "off");
  assert.equal(fit(v3(380), row("400-416V")), "match");
  assert.deepEqual(voltNeedOf("Điện áp: 400 V\nĐiện áp: 416 V", 3)?.volts, [400, 416]);
  assert.equal(voltNeedOf("Điện áp: 416 V\nĐiện áp: 440 V", 3), null);
  // "400 & 440 VAC" cùng dòng: Khoa giữ không chấm (không đổi)
  assert.equal(voltNeedOf("Điện áp: 400 & 440 VAC", 3), null);
});

test("440 V riêng: 440 ↔ 400 lệch (trước khớp: đúng 10 %), 440 ↔ 380 / 415 lệch, 440 ↔ 440 khớp", () => {
  assert.equal(fit(v3(400), row("440V")), "off");
  assert.equal(fit(v3(440), row("400V")), "off");
  assert.equal(fit(v3(415), row("440V")), "off");
  assert.equal(fit(v3(440), row("415/240V")), "off");
  assert.equal(fit(v3(380), row("254/440V")), "off");
  assert.equal(fit(v3(440), row("440V")), "match");
  assert.equal(fit(v3(440), row("254/440V")), "match");
  // HSMT nêu cả 400 và 440 (khác nhóm): không chấm
  assert.equal(voltNeedOf("Điện áp: 400 & 440 VAC", 3), null);
  assert.equal(voltNeedOf("Điện áp: 400 V\nĐiện áp: 440 V", 3), null);
});

test("480 ↔ 440 lệch (trước khớp: 440 ≥ 480 × 0,9), 480 chỉ khớp 480", () => {
  assert.equal(fit(v3(480), row("440V")), "off");
  assert.equal(fit(v3(440), row("480V")), "off");
  assert.equal(fit(v3(480), row("277/480V")), "match");
  assert.equal(fit(v3(480), row("415V")), "off");
  assert.equal(voltNeedOf("Điện áp: 440 V\nĐiện áp: 480 V", 3), null);
});

test("ghi chú '(văn bản scan ghi …)' của bản trích không là điện áp HSMT", () => {
  const t = "Máy phát điện dự phòng 350kVA: Điện áp, tần số, số pha: Điện áp 220V/380V (văn bản scan ghi 220VI390V), 3 pha, tần số 50Hz (văn bản scan ghi S0Hz)";
  assert.deepEqual(voltNeedOf(t, 3)?.volts, [380]);
  assert.ok(voltNeedOf(t, 3).quote.includes("220VI390V"));   // câu trích giữ nguyên văn
});

test("nhóm {220, 230, 240} một pha: 240 ↔ 220 khớp hai chiều; 127 / 110 / 250 chỉ đúng số", () => {
  assert.equal(fit(v1(220), row("240V")), "match");
  assert.equal(fit(v1(240), row("220V")), "match");
  assert.equal(fit(v1(230), row("220V")), "match");
  assert.equal(fit(v1(220), row("127V")), "off");
  assert.equal(fit(v1(220), row("110V")), "off");
  assert.equal(fit(v1(240), row("250V")), "off");
  assert.equal(fit(v1(127), row("127V")), "match");
  // HSMT một pha, dòng chỉ ghi hệ ba pha, không rõ pha: 0 điểm như cũ (D1)
  assert.equal(fit(v1(220), row("400/230V")), null);
  assert.equal(fit(v1(220), row("400/230V", { header: ["| Model | Single phase |"] })), "match");
  assert.equal(voltNeedOf("Điện áp: 220 V\nĐiện áp: 240 V", 1)?.volts.join(","), "220,240");
});

test("điện áp khác chỉ khớp đúng số: 127/220 ba pha, 6,3 / 6,6 kV", () => {
  // Ba pha 127/220: so điện áp dây 220, không cùng nhóm 380 → lệch
  assert.equal(fit(v3(380), row("127/220V")), "off");
  assert.equal(fit(v3(6300), row("6300V")), "match");
    assert.equal(fit(v3(6600), row("6300V")), "off");
  assert.equal(fit(v3(6300), row("6600V")), "off");
  assert.equal(voltNeedOf("Điện áp: 6,3 kV\nĐiện áp: 6,6 kV", 3), null);
  assert.deepEqual(voltNeedOf("Điện áp định mức: 6,3 kV", 3)?.volts, [6300]);
});

test("dải: khớp khi chứa một số cùng nhóm HSMT; không còn nới 10 % ra ngoài dải", () => {
  assert.equal(fit(v3(400), row("380-415V")), "match");
  assert.equal(fit(v3(380), row("390~415 V")), "match");   // 400 / 415 cùng nhóm 380, trong dải
  assert.equal(fit(v3(440), row("380-415V")), "off");      // trước khớp: 440 ≤ 415 × 1,1
  assert.equal(fit(v3(440), row("380-440V")), "match");
  assert.equal(fit(v3(480), row("380-440V")), "off");
  assert.equal(fit(v1(230), row("220-240V")), "match");
  assert.equal(fit(v1(240), row("200-220V")), "match");    // 220 cùng nhóm 240, trong dải
  assert.equal(fit(v1(240), row("100-127V")), "off");
});

test("bước chấm: 440 ↔ 400 nay là lệch → chưa rõ; cùng nhóm, khác số → giữ như cũ (không đạt bởi luật này)", () => {
  const req = [{ item: "Điện áp", requirement: "400 V, 3 pha", quote: "Điện áp: 400 V", code: "voltage", part: "genset", level: "core" }];
  const off = voltChecks({ checks: [] }, req, { line: "| G | 440V |", specs: [{ key: "voltage", value: "440V" }] });
  assert.equal(off.checks[0]?.status, "unclear");
  assert.ok(off.checks[0].voltRule);
  const same = voltChecks({ checks: [] }, req, { line: "| G | 380V |", specs: [{ key: "voltage", value: "380V" }] });
  assert.equal(same.checks.length, 0);
});
