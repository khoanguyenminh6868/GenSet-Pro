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
  assert.equal(g.fields.length, 28);
  // chưa làm: protections / alarms, io, max_sets (Khoa 02/12/2026)
  for (const k of ["protections", "alarms", "io", "max_sets"]) assert.ok(!g.fields.includes(k), k);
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
  assert.equal(S.ctlOf({ protections: [it("x")], alarms: [it("y")], io: [it("z")], max_sets: [it(32)], event_log: [it(50)] }), null);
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
  assert.equal(counts.moi + counts.khong, counts.models);
  assert.ok(counts.moi > 0 && counts.khong > 0);
});
