// easygen-1600 (Khoa duyệt 16/12/2026, cau-hoi/easygen-2-dong.md C1): tờ Woodward n1001 là MỘT tờ cho easYgen-1400 / 1600 / 1700 /
// 1800, vỡ cột như n1004 (#1797). Ảnh trang 2 của B37686A_H.pdf: cột trái "Power Supply" không nêu model (của cả tờ), "Operating
// Voltage (Reverse polarity protected) | 8.0 VDC to 35.0 VDC, Continuous Power Supply."; cột phải "Excitation current D+ (easYgen-1600,
// -1700 and -1800) | 110 mA (12 V); 230 mA (24 V)". Ngoại lệ tường minh CTL_LINE_PARTS (config-bot.mjs) + CTL_VALUE_JOIN
// (controllers-features.mjs). Đọc tệp nguồn thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { controllerSheetFacts, ctlLineParts, ctlLineTextOf } from "./config-bot.mjs";
import { controllerFeatures, ctlFeatureFields, checkCtlFeatureValues, joinOf } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "woodward.json"), "utf8"));
const ti = s.specTables.findIndex((x) => x.n === 1001), t = s.specTables[ti];
const facts = controllerSheetFacts(s, t);
const modelsOf = (line) => [...new Set(facts.filter((x) => x.f.line === line).map((x) => x.model))].sort();
const ALL = ["EASYGEN1400", "EASYGEN1600", "EASYGEN1700", "EASYGEN1800"], D_PLUS = ["EASYGEN1600", "EASYGEN1700", "EASYGEN1800"];
const L0 = "| Power Supply | Excitation current D+ | 110 mA (12 V); 230 mA (24 V)";
const L1 = "| Operating Voltage | 8.0 VDC to 35.0 VDC, Continuous Power | (easYgen-1600, -1700";
const L3 = "| (Reverse polarity protected) | Supply. | 1800)";
const OPV = "| Operating Voltage | 8.0 VDC to 35.0 VDC, Continuous Power", REV = "| (Reverse polarity protected) | Supply.";

test("tệp nguồn n1001: khối Power Supply đúng thứ tự như bảng lưu", () => {
  const src = fs.readFileSync(path.join(ROOT, "sources", "woodward", "1001.md"), "utf8").split("\n");
  const i = src.indexOf(L0);
  assert.ok(i > 0);
  assert.deepEqual(src.slice(i, i + 5), [L0, L1, "| and | -", L3, "| Maximum supply voltage | Short Time 80 V (5-10 s); Long T. 50 V"]);
  const r = t.rows.indexOf(L0);
  assert.deepEqual(t.rows.slice(r, r + 4), [L0, L1, "| and | -", L3]);
});

test("ba dòng tách ghép lại đúng nguyên văn; chỉ đúng NCC + n", () => {
  for (const line of [L0, L1, L3]) assert.equal(ctlLineParts("woodward", 1001, line).map((p) => p.text).join(" "), line);
  assert.equal(ctlLineParts("woodward", 1004, L1), null);
  assert.equal(ctlLineTextOf("woodward", 1001, L1, "EASYGEN1400"), OPV);
  assert.equal(ctlLineTextOf("woodward", 1001, L1, "EASYGEN1600"), L1);
  const f2 = controllerSheetFacts(s, { ...t, n: 9999 });
  assert.deepEqual([...new Set(f2.filter((x) => x.f.line === L1).map((x) => x.model))], ["EASYGEN1600"]);
  assert.equal(joinOf("woodward", { ...t, n: 9999 }, t.rows.indexOf(L1)), null);
});

test("cột trái của cả bốn model; ô D+ (nhãn ghi 1600, 1700, 1800) không của 1400", () => {
  assert.deepEqual(modelsOf("| Power Supply"), ALL);
  assert.deepEqual(modelsOf(OPV), ALL);
  assert.deepEqual(modelsOf(REV), ALL);
  assert.deepEqual(modelsOf("| Excitation current D+ | 110 mA (12 V); 230 mA (24 V)"), D_PLUS);
  assert.deepEqual(modelsOf("| (easYgen-1600, -1700"), D_PLUS);
  assert.deepEqual(modelsOf("| and | -"), D_PLUS);
  assert.deepEqual(modelsOf("| 1800)"), D_PLUS);
  for (const l of [L0, L1, L3]) assert.deepEqual(modelsOf(l), []);
  // Dòng sau khối vẫn của cả tờ.
  assert.deepEqual(modelsOf("| Maximum supply voltage | Short Time 80 V (5-10 s); Long T. 50 V"), ALL);
  assert.deepEqual(modelsOf("| Minimum supply voltage | 6.5 V"), ALL);
});

test("dc_supply của bốn model đủ câu như tờ in, đọc một lần; kiểm chéo nhận", () => {
  const { byModel } = controllerFeatures([s]);
  const r = t.rows.indexOf(L1), tail = t.rows.indexOf(L3);
  for (const m of ALL) {
    const dc = byModel.get(m).filter((x) => x.fid === "dc_supply" && x.src.n === 1001);
    assert.deepEqual(dc.map((x) => x.value), ["8.0 VDC to 35.0 VDC, Continuous Power Supply"], m);
    assert.deepEqual(dc[0].src, { supplierId: "woodward", n: 1001, table: ti, row: r, joinRow: tail });
    assert.equal(dc[0].raw, `${ctlLineTextOf("woodward", 1001, L1, m)} ${ctlLineTextOf("woodward", 1001, L3, m)}`);
    assert.equal(/1800\)/.test(dc[0].raw), m !== "EASYGEN1400", m);
    const doc = { id: `controller:${m}`, part: "controller", key: m, fields: ctlFeatureFields({}, byModel.get(m)) };
    assert.deepEqual(checkCtlFeatureValues([doc], [s]).bad, [], m);
    const bad = structuredClone(doc);
    bad.fields.dc_supply.find((x) => x.src.joinRow != null).raw = OPV;
    assert.equal(checkCtlFeatureValues([bad], [s]).bad.length, 1, m);
  }
});
