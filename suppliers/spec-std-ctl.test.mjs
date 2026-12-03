// Thông số bộ điều khiển từ bản chuẩn (man-thong-so-bdk, Khoa chốt 02/12/2026): ctlOf, GROUPS.ctl, so khớp mọi model.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const it = (value, extra = {}) => ({ value, suppliers: 1, origin: "ctl-sheet", ...extra });
const rows = (c) => (c ? c.sections.flatMap((s) => s.rows) : []);
const rowOf = (c, k) => rows(c).find((r) => r.key === k);

test("GROUPS.ctl: phần bộ điều khiển, khoá ảo, nhóm THÊM, một lượt tải KHÔNG has / ids", () => {
  const g = S.GROUPS.ctl;
  assert.equal(g.part, "controller");
  assert.equal(g.add, true);
  assert.equal(g.catKey, "ctlSpecs");
  assert.equal(g.has, undefined);
  assert.equal(g.ids, undefined);
  assert.deepEqual(g.fields, S.CTL_FIELDS);
  assert.equal(g.fields.length, 41);
  // nhóm thứ tư "Bảo vệ, hiển thị" (Khoa 03/12/2026): 13 trường; chưa làm: cellular_sms, governor_avr_control
  for (const k of ["protections", "alarms", "prot_overcurrent", "prot_earth_fault", "prot_reverse_power", "prot_mains_decoupling", "emergency_stop", "display", "languages", "event_log", "io", "max_sets", "ul"]) assert.ok(g.fields.includes(k), k);
  for (const k of ["cellular_sms", "governor_avr_control"]) assert.ok(!g.fields.includes(k), k);
  assert.equal(Object.values(S.GROUPS).filter((x) => x.part === "controller").length, 1);
});

test("ctlOf: bool true → Có, chữ nguyên văn; ba nhóm đúng thứ tự; số nhà cung cấp", () => {
  const c = S.ctlOf({ usb: [it(true)], can: [it(true, { suppliers: 3 })], front_ip: [it("IP65")], plc: [it(true)], dimensions: [it("102 x 55 x 40 mm (WxHxD)")] });
  assert.deepEqual(c.sections.map((s) => s.vi), ["Giao tiếp", "Điện / cơ", "Chức năng"]);
  assert.deepEqual(rowOf(c, "usb").values.map((v) => v.text), ["Có"]);
  assert.equal(rowOf(c, "can").values[0].suppliers, 3);
  assert.equal(rowOf(c, "front_ip").values[0].text, "IP65");
  assert.equal(rowOf(c, "dimensions").values[0].text, "102 x 55 x 40 mm (WxHxD)");
  assert.equal(c.top.length, 0);
  assert.equal(c.values.length, 5);
});

test("ctlOf: trường không ghi KHÔNG có dòng, bool thiếu KHÔNG thành 'Không'", () => {
  const c = S.ctlOf({ usb: [it(true)], rs232: [], rs485: null });
  assert.deepEqual(rows(c).map((r) => r.key), ["usb"]);
  for (const r of rows(c)) for (const v of r.values) assert.notEqual(v.text, "Không");
});

test("ctlOf: model không có trường nào của nhóm (kể cả chỉ trường chưa duyệt) → null, không vẽ mục", () => {
  assert.equal(S.ctlOf(null), null);
  assert.equal(S.ctlOf({}), null);
  assert.equal(S.ctlOf({ brand: [it("DEIF")], model: [it("AGC")], made_in: [it("DK")] }), null);
  assert.equal(S.ctlOf({ cellular_sms: [it(true)], governor_avr_control: [it(true)], protections: [], prot_overcurrent: null }), null);
});

test("ctlOf: nhiều giá trị khác nhau mỗi giá trị một dòng con; trùng giá trị gộp; 'Không' chỉ khi nguồn ghi false", () => {
  const c = S.ctlOf({ accuracy: [it("Current: 1 %"), it("Voltage: 1 %"), it("Current: 1 %")], plc: [it(false)] });
  assert.deepEqual(rowOf(c, "accuracy").values.map((v) => v.text).sort(), ["Current: 1 %", "Voltage: 1 %"]);
  assert.equal(rowOf(c, "accuracy").values.find((v) => v.text === "Current: 1 %").suppliers, 1);
  assert.deepEqual(rowOf(c, "plc").values.map((v) => v.text), ["Không"]);
});

test("ctlOf: mục hỏng (bool không phải boolean, chữ rỗng / quá dài / không phải chuỗi, trường không phải mảng) → null cho cả model", () => {
  for (const bad of [{ usb: [it("yes")] }, { usb: [it(1)] }, { front_ip: [it("")] }, { front_ip: [it(5)] }, { dimensions: [it("x".repeat(201))] }, { usb: "x" }, { usb: [null] }]) assert.equal(S.ctlOf(bad), null, JSON.stringify(bad));
  // một mục hỏng làm mất cả model, dù trường khác tốt
  assert.equal(S.ctlOf({ usb: [it(true)], front_ip: [it(7)] }), null);
});

test("ctlOf: giá trị một nguồn internet có nhãn riêng (không đếm là nhà cung cấp)", () => {
  const c = S.ctlOf({ usb: [{ value: true, origin: "one-source", suppliers: 0 }] });
  assert.equal(rowOf(c, "usb").values[0].oneSource, true);
});

test("groupOf('ctl') = ctlOf; nhóm khác không đổi", () => {
  const f = { usb: [it(true)] };
  assert.deepEqual(S.groupOf("ctl", f), S.ctlOf(f));
  assert.equal(S.groupOf("ctl", {}), null);
  assert.equal(S.groupOf("nope", f), null);
});

// ---------- Nhóm "Bảo vệ, hiển thị" (bdk-bao-ve-de-xuat, Khoa duyệt 03/12/2026) ----------
const BV = "Bảo vệ, hiển thị";
const secOf = (c) => c && c.sections.find((s) => s.vi === BV);

test("Bảo vệ: tên chuẩn tiếng Việt + mã ANSI; tên nguồn trùng nghĩa gộp một dòng, giữ mọi tên nguồn ở src; nhóm con theo thứ tự", () => {
  const c = S.ctlOf({ protections: [it("Overfrequency (ANSI 81H)"), it("Overfrequaency (ANSI 81O)"), it("Overspeed (ANSI 12)"), it("Reverse power (ANSI 32R)"),
    it("Busbar/mains over-voltage (ANSI 59P)"), it("Aux Battery Under Voltage (ANSI 27X)"), it("Vector shift (ANSI 78)")] });
  assert.deepEqual(c.sections.map((s) => s.vi), [BV]);
  const r = rowOf(c, "protections");
  assert.equal(r.kind, "p");
  assert.deepEqual(r.values.map((v) => `${v.subVi}|${v.text}`), ["Động cơ|Quá tốc độ (ANSI 12)", "Máy phát|Quá tần (ANSI 81H / 81O)", "Máy phát|Công suất ngược (ANSI 32R)",
    "Hoà lưới|Nhảy pha (vector shift) (ANSI 78)", "Thanh cái / lưới|Quá áp thanh cái / lưới (ANSI 59P)", "Nguồn phụ|Thấp áp nguồn phụ / ắc quy (ANSI 27X)"]);
  assert.deepEqual(r.values[1].src.sort(), ["Overfrequaency (ANSI 81O)", "Overfrequency (ANSI 81H)"]);
});

test("Bảo vệ: ca mơ hồ (47 phase sequence tách, 50P short circuit gộp quá dòng, 50N/51N gộp chạm đất, EXCESS POWER = quá tải)", () => {
  const id = (n) => S.protCanonOf(n).id;
  assert.equal(id("Phase sequence error (ANSI 47)"), "phase_sequence");
  assert.equal(id("Negative sequence voltage (ANSI 47)"), "voltage_unbalance");
  assert.equal(id("Fast over-current (Short circuit) (ANSI 50P)"), "overcurrent");
  assert.equal(id("Overcurrent (ANSI 50/50TD)"), "overcurrent");
  assert.equal(id("Inverse time neutral over-current (ANSI 50N)"), "earth_fault");
  assert.equal(id("Neutral inverse time over-current (4th CT) (ANSI 51N)"), "earth_fault");
  assert.equal(id("EXCESS POWER"), "overload");
  assert.equal(id("Under-excitation or var import (ANSI 32RV)"), "loss_excitation");
  assert.equal(id("Overload (ANSI 32F)"), "overload");
  assert.equal(id("Busbar/mains under-frequency (ANSI 81U)"), "bus_underfrequency");
  assert.equal(id("Under-frequency (ANSI 81U)"), "underfrequency");
  assert.equal(id("Something new (ANSI 99)"), null);
  assert.equal(id("UNKNOWN THING"), null);
});

test("Bảo vệ: bool prot_* / emergency_stop thêm tên chuẩn KHÔNG mã khi danh sách chưa có; đã có thì không lặp (gộp vào dòng danh sách)", () => {
  const c = S.ctlOf({ protections: [it("Reverse power (ANSI 32R)"), it("ROCOF (ANSI 81R)")], prot_reverse_power: [it(true)], prot_overcurrent: [it(true)],
    prot_mains_decoupling: [it(true)], emergency_stop: [it(true)] });
  const r = rowOf(c, "protections");
  assert.deepEqual(r.values.map((v) => v.text), ["Dừng khẩn", "Quá dòng", "Công suất ngược (ANSI 32R)", "Tốc độ biến thiên tần số (ROCOF) (ANSI 81R)"]);
  assert.deepEqual(r.values.find((v) => v.id === "reverse_power").fields, ["prot_reverse_power", "protections"]);
  assert.deepEqual(r.values.find((v) => v.id === "rocof").fields, ["prot_mains_decoupling", "protections"]);
  assert.deepEqual(r.values.find((v) => v.id === "overcurrent").src, []);
  // chỉ bool: dòng Bảo vệ vẫn có; bool mất lưới không có ROCOF / VS trong danh sách → tên chung
  const b = rowOf(S.ctlOf({ prot_mains_decoupling: [it(true)] }), "protections");
  assert.deepEqual(b.values.map((v) => `${v.subVi}|${v.text}`), ["Hoà lưới|Bảo vệ mất lưới khi hoà (ROCOF / vector shift)"]);
  // bool false chỉ khi nguồn ghi false
  assert.deepEqual(rowOf(S.ctlOf({ prot_earth_fault: [it(false)] }), "protections").values.map((v) => v.text), ["Chạm đất: nguồn ghi không có"]);
});

test("Bảo vệ / Cảnh báo: tên không khớp bảng hiện NGUYÊN VĂN (nhóm 'Tên khác'), không gom, không bỏ; cảnh báo dòng riêng", () => {
  const c = S.ctlOf({ protections: [it("Something new (ANSI 99)"), it("Overspeed (ANSI 12)")], alarms: [it("LOW BATTERY VOLTAGE"), it("WEIRD ALARM")] });
  const p = rowOf(c, "protections"), a = rowOf(c, "alarms");
  assert.deepEqual(p.values.map((v) => `${v.subVi}|${v.text}`), ["Động cơ|Quá tốc độ (ANSI 12)", "Tên khác (nguyên văn nguồn)|Something new (ANSI 99)"]);
  assert.deepEqual(a.values.map((v) => `${v.subVi}|${v.text}`), ["Nguồn phụ|Thấp áp nguồn phụ / ắc quy", "Tên khác (nguyên văn nguồn)|WEIRD ALARM"]);
  assert.equal(a.label, "Cảnh báo");
});

test("Màn hình / ngôn ngữ nguyên văn; nhật ký số + 'sự kiện'; io một dòng theo thứ tự cố định; hoà tối đa mỗi số một dòng kèm điều kiện; UL Có", () => {
  const c = S.ctlOf({ display: [it("132 × 64 px"), it("Build-in monochromatic 3.2\"")], languages: [it("Multiple language support")], event_log: [it(150)],
    io: [it({ kind: "analogue_in", count: 6 }), it({ kind: "digital_out", count: 10 }), it({ kind: "digital_in", count: 8 })],
    max_sets: [it(254, { cond: { application: "gensets and/or bus tie breakers" } }), it(32, { cond: { application: "Island power management" } }), it(127)], ul: [it(true)] });
  assert.deepEqual(secOf(c).rows.map((r) => r.label), ["Màn hình", "Ngôn ngữ", "Nhật ký sự kiện", "Ngõ vào / ra", "Hoà tối đa", "Chứng nhận UL"]);
  assert.deepEqual(rowOf(c, "display").values.map((v) => v.text).sort(), ["132 × 64 px", "Build-in monochromatic 3.2\""]);
  assert.equal(rowOf(c, "event_log").values[0].text, "150 sự kiện");
  assert.deepEqual(rowOf(c, "io").values.map((v) => v.text), ["Vào số 8 · Ra số 10 · Vào tương tự 6"]);
  assert.deepEqual(rowOf(c, "max_sets").values.map((v) => v.text), ["32 tổ máy — Island power management", "127 tổ máy", "254 tổ máy — gensets and/or bus tie breakers"]);
  assert.deepEqual(rowOf(c, "ul").values.map((v) => v.text), ["Có"]);
  // io: hai nguồn ghi hai số cho cùng loại → hiện cả hai, không cộng
  assert.equal(rowOf(S.ctlOf({ io: [it({ kind: "digital_in", count: 8 }), it({ kind: "digital_in", count: 6 })] }), "io").values[0].text, "Vào số 6 / 8");
});

test("Nhóm Bảo vệ, hiển thị: mục hỏng → null cả model; model chỉ có ba nhóm cũ → không vẽ khối thứ tư", () => {
  for (const bad of [{ protections: [it("")] }, { protections: [it(5)] }, { prot_overcurrent: [it("yes")] }, { prot_overcurrent: "x" }, { io: [it({ kind: "x", count: 1 })] },
    { io: [it({ kind: "digital_in", count: 0 })] }, { io: [it("8 DI")] }, { event_log: [it("many")] }, { max_sets: [it(32, { cond: { application: "" } })] }, { max_sets: [it(-1)] }, { ul: [it("UL")] }])
    assert.equal(S.ctlOf({ usb: [it(true)], ...bad }), null, JSON.stringify(bad));
  assert.equal(secOf(S.ctlOf({ usb: [it(true)] })), undefined);
});

test("Mọi model bộ điều khiển: giá trị hiện = giá trị bản chuẩn, model không dữ liệu không có mục", async () => {
  const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
  const { compareCtl } = await import(pathToFileURL(path.join(ROOT, "spec-std-compare-ctl.mjs")).href);
  const dir = path.join(ROOT, "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
  const built = globalThis.GenbidCatalog.build(list);
  const docs = new Map(standardOf(list, { built }).filter((d) => d.part === "controller").map((d) => [d.key, d]));
  const { rows: rs, counts } = compareCtl(built.controllers, docs);
  assert.equal(counts.thieu, 0, rs.filter((r) => r.thieuTrenMan.length).map((r) => `${r.key}: ${r.thieuTrenMan}`).join("; "));
  assert.equal(counts.thua, 0, rs.filter((r) => r.thuaTrenMan.length).map((r) => `${r.key}: ${r.thuaTrenMan}`).join("; "));
  assert.equal(counts.khongCo, 0);
  assert.equal(counts.tenChuanSai, 0, rs.filter((r) => r.tenChuanSai.length).map((r) => `${r.key}: ${r.tenChuanSai}`).join("; "));
  assert.equal(counts.moi + counts.khong, counts.models);
  assert.ok(counts.moi > 0 && counts.khong > 0);
});
