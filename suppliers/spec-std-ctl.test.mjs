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
  assert.deepEqual(r.values.map((v) => v.text), ["Quá dòng", "Công suất ngược (ANSI 32R)", "Tốc độ biến thiên tần số (ROCOF) (ANSI 81R)"]);
  assert.deepEqual(rows(c).map((x) => x.key).slice(0, 2), ["protections", "emergency_stop"]);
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

// ---------- sua-1319 (Khoa 07/12/2026): sửa tên chuẩn, phía lưới, bảng đồng nghĩa, "Dừng khẩn" dòng riêng ----------
test("sua-1319: tên kép (81O/U, 27/59, 12 & 14) ra CẢ HAI tên chuẩn; Phase rotation = sai thứ tự pha; phía lưới / thanh cái vào nhóm lưới", () => {
  const all = (n) => S.protCanonAll(n).map((x) => `${x.id}:${x.codes.join("/")}`);
  assert.deepEqual(all("Mains Protection: Over/under frequency (ANSI 81O/U)"), ["bus_overfrequency:81O", "bus_underfrequency:81U"]);
  assert.deepEqual(all("Over/under frequency (ANSI 81 O/U)"), ["overfrequency:81O", "underfrequency:81U"]);
  assert.deepEqual(all("Over/under voltage (ANSI 27/59)"), ["undervoltage:27", "overvoltage:59"]);
  assert.deepEqual(all("Engine overspeed and underspeed (ANSI 12 & 14)"), ["overspeed:12", "underspeed:14"]);
  assert.deepEqual(all("Overcurrent (ANSI 50/50TD)"), ["overcurrent:50/50TD"]);
  const id = (n) => S.protCanonOf(n).id;
  assert.equal(id("Phase rotation (ANSI 47)"), "phase_sequence");
  assert.equal(id("Unbalanced voltage (ANSI 47)"), "voltage_unbalance");
  for (const n of ["Mains Protection: Phase Sequence (ANSI 47)", "Bus Phase Sequence Wrong", "Bus Phase Sequence", "Bus Phase Seq Wrong", "MAINS PHASE ORDER FAIL"]) assert.equal(id(n), "mains_phase_order", n);
  for (const n of ["Gen Phase Sequence Wrong", "Gen Phase Seq Wrong", "Gen Reverse Phase Sequence", "Gen. Reverse Phase", "Phase Sequence (IEEE C37.2 47)"]) assert.equal(id(n), "phase_sequence", n);
  assert.equal(id("Mains Protection: Phase shift (ANSI 78)"), "vector_shift");
  // Một dòng tên kép: tên nguồn nằm ở CẢ HAI tên chuẩn, nhóm Thanh cái / lưới.
  const p = rowOf(S.ctlOf({ protections: [it("Mains Protection: Over/under frequency (ANSI 81O/U)")] }), "protections");
  assert.deepEqual(p.values.map((v) => `${v.subVi}|${v.text}|${v.src}`), ["Thanh cái / lưới|Thấp tần thanh cái / lưới (ANSI 81U)|Mains Protection: Over/under frequency (ANSI 81O/U)",
    "Thanh cái / lưới|Quá tần thanh cái / lưới (ANSI 81O)|Mains Protection: Over/under frequency (ANSI 81O/U)"]);
});

test("sua-1319: bảng đồng nghĩa (Gen / Genset / Mains / Bus, Shutdown / Warn, dấu cách, mã IEEE C37.2); ca không chắc để nguyên văn", () => {
  const id = (n) => S.protCanonOf(n).id;
  const same = { overspeed: ["Over Speed", "Over Speed Shutdown", "Over Speed Warn", "Gen. Over Speed", "Overspeed Device (IEEE C37.2 12)", "Over-speed (ANSI 12)"],
    underspeed: ["Under Speed", "Under Speed Warn", "Gen. Under Speed", "Underspeed Device (IEEE C37.2 14)"],
    fail_to_start: ["Fail to Start", "Fail To Start", "Failed to Start", "START FAIL"], fail_to_stop: ["Fail to Stop", "Failed to Stop Warn", "STOP FAIL"],
    low_temperature: ["Low Temp.", "Low Temp. Warn", "Low Temp. Warning", "Engine Temp Low", "Low Temperature"],
    emergency_stop: ["Emergency Stop"],
    undervoltage: ["Gen Under Voltage", "Gen Under Voltage Shutdown", "Genset Under Voltage", "Under Voltage Warn", "AC Undervoltage (IEEE C37.2 27)"],
    overvoltage: ["Gen Over Voltage", "Gen. Over Voltage", "Over Voltage Wan", "AC Overvoltage (IEEE C37.2 59)"],
    underfrequency: ["Gen Under Frequency", "Under Frequency Shutdown"], overfrequency: ["Gen Over Frequency", "Over Frequency Warn"],
    overcurrent: ["Gen Over Current", "Genset Over Current", "Over Current Fault", "Gen Over Current Warn", "IDMT Overcurrent (IEEE C37.2 51)", "IDMT Short Circuit (IEEE C37.2 51)"],
    earth_fault: ["Earth Fault"], reverse_power: ["Reverse Power", "Reverse Power Shutdown"], overload: ["Over Power", "Over Power Shutdown", "OVERLOAD", "EXCESS POWER"],
    current_unbalance: ["Unbalanced Current", "Negative Sequence Current", "Phase-Balance (IEEE C37.2 46)"], voltage_unbalance: ["Gen Volt Unbalance"],
    loss_excitation: ["Loss of Excitation", "Loss Excitation Fault"],
    bus_undervoltage: ["Mains Under Voltage"], bus_overvoltage: ["Mains Over Voltage"], bus_underfrequency: ["Mains Under Freq"], bus_overfrequency: ["Mains Over Freq"],
    rocof: ["Mains ROCOF"], vector_shift: ["Mains Vector Shift"],
    aux_undervoltage: ["Battery Under Voltage", "Battery Under Volt Warn", "Battery Low Voltage", "LOW BATTERY VOLTAGE", "DC Undervoltage (IEEE 37.2 27)", "Undervoltage (IEEE C37.2 27DC)"],
    aux_overvoltage: ["Battery Over Voltage", "Battery Over Volt", "Battery High Voltage", "DC Overvoltage (IEEE 37.2 59)"] };
  for (const [k, ns] of Object.entries(same)) for (const n of ns) assert.equal(id(n), k, n);
  // Không chắc / không có tên chuẩn đã duyệt: nguyên văn.
  for (const n of ["Directional Power (IEEE C37.2 32)", "Frequency Relay (IEEE C37.2 81)", "Pile Under Voltage Warn", "Freq. Error Too High", "Volt Bus Error", "Bus Error", "Genset Failed", "Power Factor Low", "Low Level", "Low Pressure", "Low Oil Pressure 2", "High Temp. 1", "Aux Low OP Alarm", "Low Coolant Warning"])
    assert.equal(id(n), null, n);
});

test("B4 (07/12/2026): bí danh của tên chuẩn ĐÃ CÓ gom; tên chưa có tên chuẩn đã duyệt / mơ hồ vẫn nguyên văn", () => {
  const id = (n) => S.protCanonOf(n).id;
  // SmartGen [1011] "| 56 | Gen Volt Imbalance": "When … the voltage unbalanced value has exceeded the pre-set limit".
  for (const n of ["Gen Volt Imbalance", "Voltage Imbalance", "Volt Unbalance"]) assert.equal(id(n), "voltage_unbalance", n);
  // Ý chưa có trong 31 tên Khoa duyệt 03/12 (chỉ đề xuất): áp dầu, nhiệt nước, nhiên liệu, nước làm mát, sạc, mất pha, cảm biến hở,
  // ECU, bảo dưỡng, hoà không thành, máy cắt đóng / mở không thành (≠ ANSI 50BF), MSC (tín hiệu từ bộ khác), "Imbalance" không kèm "volt".
  for (const n of ["Fail to Sync.", "Freq. Asynchrony", "MSC Mains Decoupling", "Current Imbalance Something", "Imbalance"]) assert.equal(id(n), null, n);
});

test("sua-1319: bool + tên nguồn cùng nghĩa gộp MỘT dòng (không lặp); 'Dừng khẩn: Có' dòng riêng dưới Bảo vệ, không còn trong nhóm Động cơ", () => {
  const c = S.ctlOf({ protections: [it("Gen Over Current"), it("Earth Fault"), it("Reverse Power"), it("Emergency Stop"), it("Mains ROCOF"), it("Over Speed")],
    prot_overcurrent: [it(true)], prot_earth_fault: [it(true)], prot_reverse_power: [it(true)], prot_mains_decoupling: [it(true)], emergency_stop: [it(true)] });
  const p = rowOf(c, "protections");
  assert.deepEqual(p.values.map((v) => `${v.subVi}|${v.text}|${v.src}|${v.fields}`), ["Động cơ|Quá tốc độ|Over Speed|protections", "Máy phát|Quá dòng|Gen Over Current|prot_overcurrent,protections",
    "Máy phát|Chạm đất|Earth Fault|prot_earth_fault,protections", "Máy phát|Công suất ngược|Reverse Power|prot_reverse_power,protections",
    "Hoà lưới|Tốc độ biến thiên tần số (ROCOF)|Mains ROCOF|prot_mains_decoupling,protections"]);
  const es = rowOf(c, "emergency_stop");
  assert.equal(es.label, "Dừng khẩn");
  assert.equal(es.kind, "es");
  assert.deepEqual(es.values.map((v) => `${v.text}|${v.src}|${v.fields}`), ["Có|Emergency Stop|emergency_stop,protections"]);
  assert.deepEqual(secOf(c).rows.map((r) => r.label), ["Bảo vệ", "Dừng khẩn"]);
  // Chỉ có Dừng khẩn: không còn dòng Bảo vệ.
  const only = S.ctlOf({ emergency_stop: [it(true)] });
  assert.deepEqual(secOf(only).rows.map((r) => `${r.label}|${r.values.map((v) => v.text)}`), ["Dừng khẩn|Có"]);
  // false chỉ khi nguồn ghi false
  assert.deepEqual(rowOf(S.ctlOf({ emergency_stop: [it(false)] }), "emergency_stop").values.map((v) => v.text), ["Không"]);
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

test("B4 câu 2 a–d (Khoa duyệt 08/12/2026): 44 tên SmartGen vào 5 tên chuẩn mới, đúng tập tên, không rộng hơn", () => {
  const id = (n) => S.protCanonOf(n).id;
  const want = {
    maintenance_due: ["Maintenance Due", "Maintenance Time 1 Due", "Maintenance Time 2 Due", "Maintenance Time 3 Due", "Maintenance Time Due", "Maintenance Time Shutdown", "Maintenance Time Warn"],
    sensor_open: ["Temp. Sensor Open", "Oil Pressure Sensor Open", "Fuel Level Sensor Open", "Oil Pressure Sensor Wrong", "Oil Pressure Open Circuit", "Oil Pressure Sensor Open Circuit", "Temp. Sensor Open Circuit",
      "Temperature Sensor Open Circuit", "Fuel Level Sensor Open Shutdown", "Fuel Level Sensor Open Warn", "Oil Pressure Sensor Open Shutdown", "Oil Pressure Sensor Open Warn"],
    breaker_op_fail: ["Gen Breaker Alarm", "Switch Fail Warn", "Transfer Fail Warn", "Breaker Switch Fail", "Gen C/O Alarm", "Gen Close Failure", "Gen Open Failure", "Ground Relay Close Failure",
      "Mains C/O Alarm", "Switch Failure", "1#ATS Fail Warn", "2#ATS Fail Warn", "Gen Switch Fail Warn", "Mains Switch Fail Warn"],
    ecu_fault: ["ECU Warn", "ECU Shutdown", "ECU Comm. Failure", "ECU shutdown", "ECU Alarm", "ECU Com Fail", "ECU Fail", "ECU Comm. Fail"],
    speed_signal_loss: ["Loss of Speed Signal", "Loss of Speed Signal Warn", "Loss Of Speed Signal Warn"],
  };
  for (const [k, ns] of Object.entries(want)) for (const n of ns) assert.equal(id(n), k, n);
  // Không rộng hơn: tên gần giống ngoài tập vẫn nguyên văn; 50BF không bị gom.
  for (const n of ["Maintenance", "Temperature Sensor Open", "Water Temp. Sensor Open", "Speed Signal", "ECU Alarm Output", "Breaker Fail", "Mains Close Failure Something", "Low Oil Pressure Sensor Open"]) assert.equal(id(n) === null || !Object.keys(want).includes(id(n)), true, n);
  assert.equal(id("Breaker Failure (ANSI 50BF)"), "breaker_fail");
  const c = S.ctlOf({ alarms: [it("Maintenance Due"), it("Mains C/O Alarm"), it("ECU Warn")] });
  assert.deepEqual(rowOf(c, "alarms").values.map((v) => `${v.subVi}|${v.text}`), ["Động cơ|Lỗi ECU / mất liên lạc ECU", "Động cơ|Đến hạn bảo dưỡng", "Máy phát|Máy cắt / chuyển nguồn đóng / mở không thành"]);
});

test("B4 câu 1 (Khoa duyệt 08/12/2026): 6 ý động cơ / máy phát gom đúng tên ENGINE_SRC cũ; mã DSE chỉ khi chính dòng nêu tên", () => {
  const id = (n) => S.protCanonOf(n).id;
  const want = {
    low_oil_pressure: ["Low Oil Pressure", "Low OP Warn", "Oil Pressure Low", "Gen Low Oil Pressure Shutdown"],
    high_coolant_temp: ["High Temp.", "High Temperature", "Engine Temp High", "High Engine Temp", "High Coolant Temperature", "Coolant Temp High", "High Temp. Shutdown"],
    low_fuel_level: ["Low Fuel Level", "Fuel Level Low Warn"],
    low_coolant_level: ["Low Coolant Level", "Low Water Level", "Water Level Low"],
    charge_fail: ["Charge Alt Fail", "Charge Alternator Failure", "Failed to Charge", "Fail to Charge Warn"],
    loss_of_phase: ["Loss of Phase", "Gen. Loss of Phase", "Gen Loss of Phase"],
  };
  for (const [k, ns] of Object.entries(want)) for (const n of ns) assert.equal(id(n), k, n);
  // Mã chỉ ghi nhận khi chính dòng nêu tên.
  assert.deepEqual(S.protCanonAll("High Coolant Temperature (IEEE C37.2 26)").map((x) => `${x.id}:${x.codes}`), ["high_coolant_temp:26"]);
  assert.deepEqual(S.protCanonAll("Low Fuel Level (IEEE C37.2 71)").map((x) => `${x.id}:${x.codes}`), ["low_fuel_level:71"]);
  assert.deepEqual(S.protCanonAll("Something (IEEE C37.2 26)"), []);
  assert.deepEqual(S.protCanonAll("Engine thing (ANSI 26)"), []);
  // Không gom: tên mơ hồ, số thứ tự, tiền tố Aux / Mains.
  for (const n of ["Low Level", "Low Pressure", "Low Oil Pressure 2", "High Temp. 1 Shutdown", "Low Fuel Level 2", "Aux Low OP Alarm", "Aux High Temp Alarm", "Low Coolant Warning", "Mains Loss of Phase"]) assert.equal(id(n), null, n);
  const c = S.ctlOf({ alarms: [it("Gen Loss of Phase"), it("Low OP Warn")] });
  assert.deepEqual(rowOf(c, "alarms").values.map((v) => `${v.subVi}|${v.text}`), ["Động cơ|Áp suất dầu thấp", "Máy phát|Mất pha"]);
});
