// Bộ điều khiển của chi tiết tổ máy (to-may-bdk; soát #1631, nghiem-thu/soat-1631.md nhánh dieu-phoi): chữ ô nguồn → model
// (GenbidToMay.ctlOf, controllersIn dùng chung KHÔNG đổi) → doc bản chuẩn (ctlPick). Doc = standardOf THẬT của các hồ sơ hãng BĐK.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay, SS = globalThis.GenbidSpecStd;
const { standardOf } = await import("./spec-standard.mjs");
const IDS = ["deep-sea-electronics", "smartgen", "comap", "deif", "jiuan-power", "pulita-energy", "tecgen-fujian"];
const SUPS = IDS.map((id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8")));
const ALL = standardOf(SUPS), BUILT = CAT.build(SUPS.filter((s) => s.status !== "incomplete"));
const DOCS = new Map(ALL.filter((d) => d.part === "controller").map((d) => [d.key, d]));
const KEYS = BUILT.controllers.map((e) => e.key);
const has = (k) => !!(DOCS.get(k) && SS.groupOf("ctl", DOCS.get(k).fields));
// Chữ nguồn → khoá doc hiện (rỗng = không doc), gen (đời / biến thể NCC không ghi), kind.
const pick = (text) => TM.ctlOf(text).models.map((m) => ({ m: `${m.brand} ${m.model}${m.suffix ? ` ${m.suffix}` : ""}`, ...TM.ctlPick(m, KEYS, has) }));

test("dữ liệu: các doc so sánh có / không có số như báo cáo soát", () => {
  for (const k of ["DSE6120MKII", "DSE6120MKIII", "DSE7320MKII", "HGM6120N", "HGM6120U", "HGM6110N", "HGM6110CAN", "INTELILITE4AMF25"]) assert.ok(has(k), k);
  for (const k of ["DSE7320", "DSE6120", "HGM6120", "HGM6110", "DSE7320MKIII", "HGM6110NR"]) assert.ok(!has(k), k);
});

test("soát #1631 lỗi 2: đuôi đời / hậu tố viết cách hoặc trong ngoặc — chỉ doc đúng model + đuôi, không đời khác, không 'không ghi đời'", () => {
  const cases = [
    ["Deepsea 6120 MKII", "MKII", ["DSE6120MKII"]], ["Deepsea 6120 MK2", "MK2", ["DSE6120MKII"]], ["Deepsea 7320 MKIII", "MKIII", []],
    ["DSE7320 (MKII)", "MKII", ["DSE7320MKII"]], ["Deepsea 7320 (MK2)", "MK2", ["DSE7320MKII"]],
    ["HGM 6120 U", "U", ["HGM6120U"]], ["HGM6120 U", "U", ["HGM6120U"]], ["Smartgen 6120 U", "U", ["HGM6120U"]],
    ["HGM 6110 NR", "NR", []], ["HGM6110 CAN", "CAN", ["HGM6110CAN"]],
  ];
  for (const [text, suffix, keys] of cases) {
    const [m] = TM.ctlOf(text).models;
    assert.equal(m?.suffix, suffix, text);
    const p = TM.ctlPick(m, KEYS, has);
    assert.deepEqual(p.keys, keys, text);
    assert.equal(p.gen, false, `${text}: nguồn ghi đuôi thì không bao giờ là "không ghi đời"`);
    assert.equal(p.kind, null, text);
  }
  // Viết liền như cũ.
  assert.deepEqual(pick("HGM6120U")[0].keys, ["HGM6120U"]);
  assert.deepEqual(pick("DSE7320MKII")[0].keys, ["DSE7320MKII"]);
  // Không phải đuôi: chữ thường / dài ("Control System"), trong ngoặc không phải MK ("(AMF + ATS)", "(RS-485 MODBUS)").
  for (const t of ["Smartgen HGM6120 Control System", "Deep Sea DSE7320 / ComAp AMF25 (AMF + ATS)", "DSE7320 / ComAp AMF25 (RS-485 MODBUS)", "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)"])
    assert.ok(TM.ctlOf(t).models.every((m) => !m.suffix), t);
});

test("soát #1631 lỗi 1: ô hai bộ mà một bộ không nhận ra vẫn là hai bộ; không nhận ra một mình thì như cũ", () => {
  const c = TM.ctlOf("DSE7320 / EMCP4.4");
  assert.deepEqual(c.models.map((m) => m.key), ["DSE7320"]);
  assert.deepEqual(c.unknown, ["EMCP4.4"]);
  assert.deepEqual(c.tags, ["Deep Sea DSE7320"], "ô lọc không đổi");
  for (const t of ["HGM6110/DSE7320", "DSE7320 / SmartGen", "Deep Sea DSE7320 / ComAp AMF25 (AMF + ATS)", "Deep Sea DSE6120 / SmartGen HGM6120", "RUIFEN6120", "FG100", "Mebay 6120", "DSE7320 / ComAp AMF25 (RS-485 MODBUS)"])
    assert.deepEqual(TM.ctlOf(t).unknown, [], t);
  assert.deepEqual(TM.ctlOf("Mebay 6120").brands, ["Mebay"]);
  // Thứ tự như ô nguồn ghi.
  assert.deepEqual(TM.ctlOf("HGM6110/DSE7320").models.map((m) => m.key), ["HGM6110", "DSE7320"]);
});

test("soát #1631 lỗi 3: hậu tố N / tên đầy đủ là 'biến thể', MK là 'đời'; DSE6120 hiện cả MKII và MKIII, đời chưa có số thì nêu tên", () => {
  const [d6] = pick("Deep Sea DSE6120");
  assert.deepEqual(d6.keys, ["DSE6120MKII", "DSE6120MKIII"]); // MKII có số từ manual 057-236, nguồn 1089 (#1638)
  assert.equal(d6.gen, true);
  assert.equal(d6.kind, "đời");
  assert.deepEqual(d6.noData, []);
  // Đời có trong hệ thống mà chưa có số: giả MKII chưa có số.
  const p6 = TM.ctlPick(TM.ctlOf("Deep Sea DSE6120").models[0], KEYS, (k) => k !== "DSE6120MKII" && has(k));
  assert.deepEqual([p6.keys, p6.gen, p6.noData], [["DSE6120MKIII"], true, ["DSE6120MKII"]]);
  const [d7] = pick("DSE7320");
  assert.deepEqual([d7.keys, d7.kind], [["DSE7320MKII"], "đời"]);
  for (const [t, k] of [["Smartgen 6120", "HGM6120N"], ["Smartgen HGM6110", "HGM6110N"], ["ComAp AMF25", "INTELILITE4AMF25"]]) {
    const [p] = pick(t);
    assert.deepEqual([p.keys, p.gen, p.kind], [[k], true, "biến thể"], t);
  }
});

test("mọi chữ nguồn có dòng thật của báo cáo soát (34 cặp chữ × model): doc hiện y bảng soát, trừ ca lỗi 1", () => {
  const table = [
    ["Deep Sea DSE6120", ["DSE6120MKII", "DSE6120MKIII"]], ["Smartgen 6120", ["HGM6120N"]], ["ComAp InteliNano AMF 5", ["INTELINANOAMF5"]], ["DEIF-SGC420", ["SGC420"]],
    ["HGM6110/DSE7320", ["HGM6110N", "DSE7320MKII"]], ["DSE7320", ["DSE7320MKII"]], ["DSE6120", ["DSE6120MKII", "DSE6120MKIII"]], ["DSE7420", ["DSE7420"]],
    ["DSE7320 / SmartGen", ["DSE7320MKII"]], ["Deepsea Brand Model DSE7320", ["DSE7320MKII"]], ["DSE7410", ["DSE7410"]], ["Deepsea DSE7320", ["DSE7320MKII"]],
    ["Smartgen HGM6120N", ["HGM6120N"]], ["Deep Sea DSE6120 / SmartGen HGM6120", ["DSE6120MKII", "DSE6120MKIII", "HGM6120N"]], ["Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)", ["DSE7320MKII", "HGM6120N"]],
    ["Smartgen HGM6120 Control System", ["HGM6120N"]], ["Deepsea 6120", ["DSE6120MKII", "DSE6120MKIII"]], ["Deep Sea DSE7320 / ComAp AMF25 (AMF + ATS)", ["DSE7320MKII", "INTELILITE4AMF25"]],
    ["DSE7320 / ComAp AMF25 (RS-485 MODBUS)", ["DSE7320MKII", "INTELILITE4AMF25"]], ["Deep Sea DSE7320 / SmartGen HGM6120", ["DSE7320MKII", "HGM6120N"]], ["DSE7320 / EMCP4.4", ["DSE7320MKII"]],
    ["Smartgen HGM6110", ["HGM6110N"]], ["HGM6110N", ["HGM6110N"]], ["HGM6120N", ["HGM6120N"]], ["DSE6020", ["DSE6020"]],
    ["RUIFEN6120", []], ["FG100", []], ["Mebay 6120", []],
  ];
  for (const [t, want] of table) assert.deepEqual(pick(t).flatMap((p) => p.keys), want, t);
});
