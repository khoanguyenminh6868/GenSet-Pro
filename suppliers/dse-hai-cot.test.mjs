// node --test suppliers/dse-hai-cot.test.mjs — dse-hai-cot (Khoa 07/12/2026 duyệt "tờ DSE hai cột mở việc riêng"): tờ DSEGenset
// viết hai model thành MỘT mã ở tiêu đề ("DSE6010/20 MKII", "DSE4610/20", "DSE7210/20"; deep-sea-electronics 1007 / 1009 / 1011).
// (1) Ô CHỈ là tên một model ("| DSE6020 MKII | MAXIMUM OPERATING CURRENT", "| DSE6010 MKII | 40 mA …", "DSE4610" một mình,
//     "| (DSE6020 MKII only) | • Fully configurable …", "| DSE7220 ONLY | (Flexible with CAN)") là chú thích ảnh / nhãn ô của cột
//     trái dính dòng cột phải: không mở mục, không giới hạn ô khác. Trước đó "| DSE6010 MKII | 40 mA …" làm cả phần thông số +
//     Key Features (dòng 94–172) chỉ của DSE6010 MKII; model AMF mất event_log / remote_start / scheduler / can / usb …
// (2) Tiêu đề chữ hoa kết thúc "<model> ONLY" ("MAINS (UTILITY) DSE4620 ONLY"): khối dải đo dưới nó của riêng model đó tới tiêu đề
//     chữ hoa kế ("OUTPUTS"); "… RANGE" là tiêu đề con của khối.
// (3) Tờ khác không đổi: tiêu đề không viết một mã hai model thì ô tên model vẫn là tiêu đề ("| HGM410 | Panel Indicators").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const C = await import("./config-bot.mjs");
const F = await import("./controllers-features.mjs");
const dse = JSON.parse(fs.readFileSync(path.join(here, "cn", "deep-sea-electronics.json"), "utf8"));
const sheet = (n) => dse.specTables.find((t) => t.n === n);
const modelsOf = (out, re) => [...new Set(out.filter((x) => re.test(x.f.line)).map((x) => x.model))].sort();
const run = (title, rows) => C.controllerSheetFacts({ id: "x" }, { n: 1, title, rows });

test("DSE6010/20 MKII (1007): chú thích '| DSE6010 MKII | 40 mA …' không mở mục, phần thông số + Key Features là của cả hai", () => {
  const out = C.controllerSheetFacts(dse, sheet(1007)), both = ["DSE6010MKII", "DSE6020MKII"];
  for (const re of [/^\| DSE6020 MKII \| MAXIMUM OPERATING CURRENT$/, /^\| DSE6010 MKII \| 40 mA at 12 V/, /^15 V to 415 V AC \(Ph to N\)$/, /Configurable event log \(50\)/, /Configurable remote start input/, /Engine run-time scheduler/, /CAN, MPU and alternator/, /^-30°C to \+70°C$/, /216 mm x 158 mm x 43 mm/])
    assert.deepEqual(modelsOf(out, re), both, String(re));
  // Dòng tự nêu model ("(DSE6020 MKII)" trong ô có chữ khác) vẫn của model đó.
  assert.deepEqual(modelsOf(out, /Control Module and the DSE6020/), ["DSE6020MKII"]);
});

test("DSE4610/20 (1009): 'DSE4610' một mình không mở mục; 'MAINS (UTILITY) DSE4620 ONLY' giữ khối dải đo cho DSE4620 tới 'OUTPUTS'", () => {
  // By row index (R154: "VOLTAGE RANGE" … of the generator block repeat these mains lines further down, for both models).
  const t = sheet(1009), out = C.controllerSheetFacts(dse, t), at = (i) => [...new Set(out.filter((x) => x.f.row === i).map((x) => x.model))].sort();
  const i = t.rows.indexOf("MAINS (UTILITY) DSE4620 ONLY");
  assert.ok(i > 0);
  assert.deepEqual(t.rows.slice(i, i + 7), ["MAINS (UTILITY) DSE4620 ONLY", "VOLTAGE RANGE", "15 V to 415 V AC (Ph to N)", "26 V to 719 V AC (Ph to Ph)", "FREQUENCY RANGE", "3.5 Hz to 75 Hz", "OUTPUTS"]);
  for (let j = i; j < i + 6; j++) assert.deepEqual(at(j), ["DSE4620"], t.rows[j]);
  assert.deepEqual(at(i + 6), ["DSE4610", "DSE4620"]);
  assert.deepEqual(at(i + 7), ["DSE4610", "DSE4620"]);
  for (const re of [/^MAXIMUM DEEP SLEEP CURRENT$/, /Event log \(50\)/, /Configurable remote start input/, /140 mm x 113 mm x 43 mm/])
    assert.deepEqual(modelsOf(out, re), ["DSE4610", "DSE4620"], String(re));
});

test("DSE7210/20 (1011): '| DSE7210 | MAXIMUM STANDBY CURRENT' không mở mục; dòng '(DSE7210 only)' / '(DSE7220)' giữ model của nó", () => {
  const out = C.controllerSheetFacts(dse, sheet(1011));
  for (const re of [/^\| DSE7210 \| MAXIMUM STANDBY CURRENT$/, /^\| DSE7220 ONLY \| \(Flexible with CAN\)$/, /Reverse power \(kW & kV Ar\)/, /Configurable event log \(100\)/, /Integral PLC editor/, /240 mm x 181 mm x 42 mm/])
    assert.deepEqual(modelsOf(out, re), ["DSE7210", "DSE7220"], String(re));
  assert.deepEqual(modelsOf(out, /balancing timer \(DSE7210 only\)/), ["DSE7210"]);
  assert.deepEqual(modelsOf(out, /Automatic load transfer \(DSE7220\)/), ["DSE7220"]);
  assert.deepEqual(modelsOf(out, /^15 V - 333 V AC \(L-N\)$/), ["DSE7220"]);
});

test("Bản chuẩn: model AMF của ba tờ nhận đủ chức năng chung như model Auto Start", () => {
  const all = F.controllerFeatures([dse]).byModel, vals = (m) => new Set((all.get(m) || []).filter((v) => [1007, 1009, 1011].includes(v.src.n)).map((v) => v.fid));
  for (const [a, b] of [["DSE6010MKII", "DSE6020MKII"], ["DSE4610", "DSE4620"], ["DSE7210", "DSE7220"]]) {
    const A = vals(a), B = vals(b);
    assert.ok(A.has("event_log") && A.has("scheduler") && A.has("usb"), a);
    // Mọi trường bản Auto Start nhận từ tờ chung thì bản AMF cũng nhận (trước: event_log, scheduler, usb… chỉ bản Auto Start).
    for (const f of A) assert.ok(B.has(f), `${b} thiếu ${f}`);
  }
});

test("Luật nhãn ô chỉ áp cho tờ viết hai model thành một mã: tờ khác giữ ô tên model là tiêu đề", () => {
  const rows = ["| HGM410 | Panel Indicators", "Running indicator"];
  assert.deepEqual(run("HGM410/HGM420 Genset Controller", rows).filter((x) => x.f.line === "Running indicator").map((x) => x.model), ["HGM410"]);
  const joint = run("Datasheet: DSEGenset | DSE7210/20 | X", ["| DSE7220 | during cranking.", "MAXIMUM OPERATING CURRENT"]);
  assert.deepEqual(joint.filter((x) => x.f.line === "MAXIMUM OPERATING CURRENT").map((x) => x.model).sort(), ["DSE7210", "DSE7220"]);
  // Tiêu đề cắt hai dòng vẫn là tiêu đề của cả hai model.
  const cut = run("Datasheet: DSEGenset | DSE7210/20 | X", ["| DSE7210 | Auto Start", "| & | DSE7220", "Common line"]);
  assert.deepEqual(cut.filter((x) => x.f.line === "Common line").map((x) => x.model).sort(), ["DSE7210", "DSE7220"]);
});
