// node --test suppliers/*.test.mjs — số của NCC khác qua bản chuẩn ở bước chấm (cham-so-ncc-khac, Khoa 07/12/2026 "làm 3").
// Check động cơ "chưa rõ" mà nguồn của cấu hình không ghi: ghi số + NCC; khớp yêu cầu → "cần xác nhận"; không bao giờ "đạt".
// Ca theo điều tra IB2600601829 (bản chuẩn 07/12): 6BTA5.9G5 tốc độ 1500 rpm (ade-power), 1104D-E44TAG1 dầu 8 / 8,4 (thiếu đơn vị).
import test from "node:test";
import assert from "node:assert/strict";
import { stdOtherChecks, stdOtherRelease } from "./config-bot.mjs";

const REQS = [
  { code: "speed", item: "Tốc độ quay", requirement: "1500 v/p", part: "engine" },
  { code: "oil_capacity", item: "Dung tích dầu bôi trơn", requirement: "12,8 L", part: "engine" },
  { code: "compression", item: "Tỷ số nén", requirement: "17,5:1", part: "engine" },
  { code: "governor", item: "Bộ điều tốc", requirement: "Cơ khí", part: "engine" },
];
const chk = (item, requirement, extra = {}) => ({ item, part: "engine", status: "unclear", offered: "Nguồn chưa ghi", requirement, ...extra });
const cfg = (model, checks, sups = ["green-power-generators"]) => ({ engine: { model }, suppliers: sups.map((supplierId) => ({ supplierId })), checks });
const OTHER = {
  "6BTA59G5": { speed: [{ value: 1500, unit: "rpm", ids: ["ade-power"], raw: "1500 rpm" }], governor: [{ value: "electronic", ids: ["ade-power"] }] },
  "1104DE44TAG1": { oil_capacity: [{ value: 8, missing: ["unit"], ids: ["rise-power", "yunding-jiangsu"] }, { value: 8.4, missing: ["unit"], ids: ["jianghao-genset"] }] },
  "4M10G4D0": { compression: [{ value: 17.5, ids: ["powerpack"] }], oil_capacity: [{ value: 12, unit: "L", ids: ["powerpack"] }] },
};

test("khớp yêu cầu (1500 v/p ↔ 1500 rpm của NCC khác) → cần xác nhận, ghi số + NCC; không bao giờ đạt", () => {
  const c = stdOtherChecks(cfg("6BTA5.9G5", [chk("Tốc độ quay", "1500 v/p")]), REQS, OTHER);
  const x = c.checks[0];
  assert.equal(x.status, "confirm");
  assert.equal(x.confirm, "document");
  assert.match(x.note, /bản chuẩn có số của NCC khác cùng model 6BTA5\.9G5: 1500 v\/p \(ade-power\); khớp yêu cầu HSMT/);
  assert.deepEqual(x.stdOther, { field: "speed", agree: true });
});

test("trường chữ (điều tốc) và số thiếu đơn vị: chỉ ghi chú, giữ chưa rõ", () => {
  const a = stdOtherChecks(cfg("6BTA5.9G5", [chk("Bộ điều tốc", "Cơ khí")]), REQS, OTHER).checks[0];
  assert.equal(a.status, "unclear");
  assert.match(a.note, /electronic \(ade-power\); nguồn của cấu hình không ghi; cần NCC của cấu hình xác nhận\./);
  const b = stdOtherChecks(cfg("1104D-E44TAG1", [chk("Dung tích dầu bôi trơn", "12,8 L")]), REQS, OTHER).checks[0];
  assert.equal(b.status, "unclear");
  assert.match(b.note, /8 \(nguồn không ghi đơn vị\) \(rise-power, yunding-jiangsu\); 8\.4 \(nguồn không ghi đơn vị\) \(jianghao-genset\)/);
});

test("khác yêu cầu (12 L ↔ 12,8 L) → giữ chưa rõ, ghi KHÁC; tỉ số nén cùng số → cần xác nhận", () => {
  const c = stdOtherChecks(cfg("4M10G4D0", [chk("Dung tích dầu bôi trơn", "12,8 L"), chk("Tỷ số nén", "17,5:1")]), REQS, OTHER);
  assert.equal(c.checks[0].status, "unclear");
  assert.match(c.checks[0].note, /12 L \(powerpack\); KHÁC yêu cầu HSMT; chưa tính là đạt\./);
  assert.equal(c.checks[1].status, "confirm");
});

test("danh sách trắng: ≥ / tối thiểu / ≤ / từ X đến Y được so; dạng ngoài danh sách chỉ ghi chú", () => {
  const sp = (req) => stdOtherChecks(cfg("6BTA5.9G5", [chk("Tốc độ quay", req)]), REQS, OTHER).checks[0];
  for (const req of ["≥ 1500 v/p", "tối thiểu: 1500 rpm", "không nhỏ hơn 1500 vòng/phút", "≤ 1500", "từ 1500 đến 1800 v/p", "1500 – 1800 rpm"]) {
    assert.equal(sp(req).status, "confirm", req);
    assert.match(sp(req).note, /khớp yêu cầu HSMT/, req);
  }
  assert.match(sp("≥ 1800 v/p").note, /KHÁC yêu cầu HSMT/);
  // Ngoài danh sách trắng: không so (không "khớp", không "KHÁC").
  for (const req of ["1800 - 1500 v/p", "từ 1800 đến 1500 rpm", "1500 v/p hoặc tương đương", "xấp xỉ 1500 v/p", "⩾ 1500 v/p", "above 1500 rpm", "at least 1800 rpm", "1500 v/p trở xuống", "nhỏ nhất 1800 v/p", "1500 v/p (50 Hz)"]) {
    const x = sp(req);
    assert.equal(x.status, "unclear", req);
    assert.match(x.note, /nguồn của cấu hình không ghi/, req);
  }
});

test("soát #1339: chữ so sánh trơn (trên / lớn hơn / ít nhất) không so; dấu chấm nghìn 1.500 = 1500", () => {
  const O = { ...OTHER, "4M10G4D0": { ...OTHER["4M10G4D0"], oil_capacity: [{ value: 4.5, unit: "L", ids: ["powerpack"] }], cylinders: [{ value: 6, ids: ["powerpack"] }] } };
  const R = [...REQS, { code: "cylinders", item: "Số xi lanh", requirement: "ít nhất 4 xi lanh", part: "engine" }];
  for (const req of ["trên 4,5 lít", "lớn hơn 4,5 lít", "nhỏ hơn 4,5 lít", "dưới 4,5 lít"]) {
    const x = stdOtherChecks(cfg("4M10G4D0", [chk("Dung tích dầu bôi trơn", req)]), REQS, O).checks[0];
    assert.equal(x.status, "unclear", req);
    assert.match(x.note, /nguồn của cấu hình không ghi/, req);
    assert.doesNotMatch(x.note, /khớp yêu cầu|KHÁC/, req);
  }
  const cyl = stdOtherChecks(cfg("4M10G4D0", [chk("Số xi lanh", "ít nhất 4 xi lanh")]), R, O).checks[0];
  assert.equal(cyl.status, "unclear");
  assert.match(cyl.note, /6 \(powerpack\); nguồn của cấu hình không ghi/);
  const sp = stdOtherChecks(cfg("6BTA5.9G5", [chk("Tốc độ quay", "1.500 v/p")]), REQS, OTHER).checks[0];
  assert.equal(sp.status, "confirm");
  assert.match(sp.note, /khớp yêu cầu HSMT/);
});

test("soát #1339 lần 2: 1,500 rpm = 1500; ≈ / ~ / từ không so; số a.bbb / a,bbb ở trường lít không so", () => {
  const O = { ...OTHER, "4M10G4D0": { oil_capacity: [{ value: 6, unit: "L", ids: ["powerpack"] }], cylinders: [{ value: 6, ids: ["powerpack"] }] } };
  const R = [...REQS, { code: "cylinders", item: "Số xi lanh", requirement: "từ 4 xi lanh", part: "engine" }];
  const sp = stdOtherChecks(cfg("6BTA5.9G5", [chk("Tốc độ quay", "1,500 rpm")]), REQS, OTHER).checks[0];
  assert.equal(sp.status, "confirm");
  for (const req of ["≈ 4,5 lít", "~4,5 lít", "4.500 L", "12.700 lít", "4,500 L"]) {
    const x = stdOtherChecks(cfg("4M10G4D0", [chk("Dung tích dầu bôi trơn", req)]), REQS, O).checks[0];
    assert.equal(x.status, "unclear", req);
    assert.doesNotMatch(x.note, /khớp yêu cầu|KHÁC/, req);
  }
  const cyl = stdOtherChecks(cfg("4M10G4D0", [chk("Số xi lanh", "từ 4 xi lanh")]), R, O).checks[0];
  assert.equal(cyl.status, "unclear");
  assert.doesNotMatch(cyl.note, /KHÁC/);
  // Vẫn so như trước: số trơn có phẩy thập phân, xi lanh cùng số.
  assert.equal(stdOtherChecks(cfg("4M10G4D0", [chk("Dung tích dầu bôi trơn", "6,0 lít")]), REQS, O).checks[0].status, "confirm");
  const c6 = stdOtherChecks(cfg("4M10G4D0", [chk("Số xi lanh", "6 xi lanh thẳng hàng")]), [...REQS, { code: "cylinders", item: "Số xi lanh", part: "engine" }], O).checks[0];
  assert.equal(c6.status, "confirm");
});

test("không đụng: check có câu trích nguồn, check đạt / không đạt, nhóm, phần khác động cơ, model không có số", () => {
  const keep = [chk("Tốc độ quay", "1500 v/p", { sourceQuote: "| 1500 |" }), chk("Tốc độ quay", "1500 v/p", { status: "met" }),
    chk("Tốc độ quay", "1500 v/p", { parts: [{ item: "a", status: "unclear" }] }), chk("Tốc độ quay", "1500 v/p", { part: "genset" }),
    chk("Tốc độ quay", "1500 v/p", { unverified: true })];
  const before = JSON.stringify(keep);
  stdOtherChecks(cfg("6BTA5.9G5", keep), REQS, OTHER);
  assert.equal(JSON.stringify(keep), before);
  const none = [chk("Tốc độ quay", "1500 v/p")];
  stdOtherChecks(cfg("S6R-PTA", none), REQS, OTHER);
  assert.equal(none[0].status, "unclear");
  assert.equal(none[0].note, undefined);
});

test("NCC của chính cấu hình có trong ids: ghi rõ", () => {
  const x = stdOtherChecks(cfg("6BTA5.9G5", [chk("Tốc độ quay", "1500 v/p")], ["ade-power"]), REQS, OTHER).checks[0];
  assert.match(x.note, /\(ade-power, NCC của cấu hình\)/);
});

test("lũy đẳng: release rồi chấm lại ra đúng JSON; release trả về check gốc (giữ ghi chú của agent)", () => {
  const orig = chk("Tốc độ quay", "1500 v/p", { note: "Agent ghi." });
  const x = JSON.parse(JSON.stringify(orig));
  const c = cfg("6BTA5.9G5", [x]);
  stdOtherChecks(c, REQS, OTHER);
  const once = JSON.stringify(c);
  stdOtherRelease(x);
  assert.deepEqual(x, orig);
  stdOtherChecks(c, REQS, OTHER);
  assert.equal(JSON.stringify(c), once);
  // chấm hai lần không release: không lặp ghi chú
  stdOtherChecks(c, REQS, OTHER);
  assert.equal((c.checks[0].note.match(/bản chuẩn có số/g) || []).length, 1);
});

test("xếp hạng (Khoa 08/12/2026): mục stdOther 'cần xác nhận' tính như chưa rõ; confirm khác giữ không tính", async () => {
  const { scoreOf } = await import("./config-bot.mjs");
  const base = { engine: { model: "6BTA5.9G5" }, suppliers: [{ supplierId: "green-power-generators" }] };
  const unclear = { ...base, checks: [chk("Tốc độ quay", "1500 v/p")] };
  const viaOther = stdOtherChecks({ ...base, checks: [chk("Tốc độ quay", "1500 v/p")] }, REQS, OTHER);
  assert.equal(viaOther.checks[0].status, "confirm");
  assert.deepEqual(scoreOf(viaOther), scoreOf(unclear));
  assert.equal(scoreOf(viaOther)[3], 1);
  // confirm khác (order / document không phải stdOther) vẫn không bị trừ
  const plain = { ...base, checks: [{ item: "BĐK đời", part: "engine", status: "confirm", confirm: "order" }] };
  assert.equal(scoreOf(plain)[3], 0);
  // gỡ stdOther (release) trả về chưa rõ: cùng điểm
  stdOtherRelease(viaOther.checks[0]);
  assert.deepEqual(scoreOf(viaOther), scoreOf(unclear));
});
