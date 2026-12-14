// node --test suppliers/web-dot-6-bo-cuc.test.mjs — web-dot-6-bo-cuc (Khoa 14/12/2026 "thử viết bộ đọc mới cho NCC đổi bố cục"):
// trang cũ đổi bố cục ở lượt cào 13/12/2026 (thu-cao/dot6-g*). Báo cáo: nghiem-thu/web-dot-6-bo-cuc.md (nhánh dieu-phoi).
// - supermaly: khối thông số của chính tổ máy nay HAI CỘT ("| Genset Model：SC700GFK | Steady State Voltage Regulation： ≤±0.5%");
//   `PAIR_LABEL_ROWS` (catalog.js) đọc hàng hai cặp "nhãn：giá trị" thành hai hàng, CHỈ ở NCC + n trong danh sách (n200–n205 = bản cào
//   mới của n101–n106, để CẠNH bản cũ vì trang mới không còn dòng "Noise(LP1m)").
// - weichai-heavy-machinery n334 / n335: bản mới của n120 / n121 thẳng cột (bản cũ lệch: mã tổ máy đọc làm mã động cơ); bản cũ n120 / n121 đã bỏ (C1, Khoa duyệt 15/12/2026).
// - welland-power n104: bản cào mới thay bản cũ (thêm dòng 53WC1675B01; bản cũ không có bản ghi riêng nào).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const J = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
const SRC = (id, n) => fs.readFileSync(new URL(`./sources/${id}/${n}.md`, import.meta.url), "utf8").split("\n");
const sup = (id, rows, n = 200) => ({ id, country: "CN", confidence: "medium", role: "genset_oem", specTables: [{ n, title: "Cummins 625KVA Diesel Generator Set", header: [], rows }] });
const ROWS = [
  "| Genset Model：SC700GFK | Steady State Voltage Regulation： ≤±0.5%",
  "| Power：625KVA | Transient Voltage Regulation： ≤±15%",
  "| Voltage：400V/230V | Voltage Waveform Distortion Degree： ≤5%",
  "| Frequency/Speed：50Hz/1500rpm | Steady State Frequency Regulation： ≤±2%",
  "| Size(mm):4700*2100*2400 | Weight：6000KG",
  "| Model: KTAA19-G6A | Type: 4-stroke, exhaust gas turbocharged, direct injection compression-ignition",
  "| Power: 762.5KVA | Compression ratio：13.9:1",
  "| Displacement: 19L | Bore*Stroke: 159mm*159mm",
  "| Model: HC534FS | Wiring: three-phase four-wire, Y-type connection",
  "| Power: 762.5KVA | Adjustment method: AVR (automatic voltage regulator)",
  "| Voltage: 400V/230V | Output frequency: 50Hz",
  // Khối tổ máy liên quan (một cột, như bản cũ): trang có ≥ 2 dòng "Genset Model" thì mỗi dòng mở một tổ máy (bareModel).
  "| Genset Model：SC85GFK",
  "| Power：75KVA",
  "| Model: 4BTA3.9-G11",
  "| Model: UC224F",
];

test("supermaly n200: mọi dòng mẫu là nguyên văn tệp nguồn (bản cào 13/12/2026)", () => {
  const src = SRC("supermaly", 200);
  assert.ok(src.includes("Accessed: 2026-12-13"));
  for (const r of ROWS.filter((r) => !/Steady State Frequency|Voltage Waveform/.test(r))) assert.ok(src.some((l) => l.trim() === r), r);
});

test("supermaly, n trong danh sách: hàng hai cặp nhãn đọc ra tổ máy chính của trang", () => {
  const r = C.fromSupplier(sup("supermaly", ROWS));
  const e = r.find((x) => x.kind === "engine" && x.genset === "SC700GFK"), a = r.find((x) => x.kind === "alternator" && x.genset === "SC700GFK");
  assert.deepEqual([e.model, e.genset, a.model], ["KTAA19-G6A", "SC700GFK", "HC534FS"]);
  assert.deepEqual(e.power, { rated: { kVA: 625 } });
  assert.equal(e.freq, 50);
  const sp = Object.fromEntries(e.specs.map((x) => [x.key, x.value]));
  assert.equal(sp.compr, "13.9:1");
  assert.equal(sp.disp, "19L");
  assert.equal(sp.dims, "4700*2100*2400");
  assert.equal(sp.weight, "6000KG");
});

test("ca âm: NCC khác, hay supermaly ở n ngoài danh sách, với cùng hàng: như cũ (không tách)", () => {
  const own = (r) => r.filter((x) => x.genset === "SC700GFK");
  assert.equal(own(C.fromSupplier(sup("khac-ncc", ROWS))).length, 0, "NCC khác");
  assert.equal(own(C.fromSupplier(sup("supermaly", ROWS, 108))).length, 0, "supermaly n108 (chưa duyệt mở rộng)");
  assert.equal(C.fromSupplier(sup("supermaly", ROWS, 108)).filter((x) => x.genset === "SC85GFK").length, 2, "khối một cột vẫn đọc như cũ");
});

test("ca âm: hàng hai ô mà một ô không phải nhãn：giá trị thì không tách", () => {
  const rows = ["| Genset Model：SC700GFK", "| Power：625KVA", "| Model | KTAA19-G6A", "| Model: HC534FS"];
  const before = C.fromSupplier(sup("khac-ncc", rows, 200)), after = C.fromSupplier(sup("supermaly", rows, 200));
  assert.deepEqual(after.map((x) => [x.kind, x.model]), before.map((x) => [x.kind, x.model]));
});

test("supermaly cn/: n200–n205 ra tổ máy chính của trang cũ n101–n106, cùng số với bản cũ", () => {
  const s = J("./cn/supermaly.json"), recs = C.fromSupplier(s);
  const pairs = [[101, 200, "SC700GFK"], [102, 201, "SW275GFK"], [103, 202, "SS350GFS"], [104, 203, "SN400GFK"], [105, 204, "SY500GFS"], [106, 205, "SW500GFS"]];
  for (const [o, n, g] of pairs) {
    assert.equal(s.sources.find((x) => x.n === n).url, s.sources.find((x) => x.n === o).url, `n${n} cùng URL n${o}`);
    const a = recs.find((x) => x.n === o && x.genset === g && x.kind === "engine"), b = recs.find((x) => x.n === n && x.genset === g && x.kind === "engine");
    assert.ok(a && b, `${g}: n${o} và n${n}`);
    assert.equal(b.model, a.model);
    assert.deepEqual(b.power, a.power);
    for (const sp of a.specs.filter((x) => x.key !== "noise")) assert.ok(b.specs.some((x) => x.key === sp.key && x.value === sp.value), `${g} ${sp.key}`);
  }
  // Vì sao giữ bản cũ: độ ồn của SC700GFK chỉ còn ở bản cũ n101 (trang mới không in dòng Noise của khối chính).
  const noise = (n) => recs.find((x) => x.n === n && x.genset === "SC700GFK" && x.kind === "engine").specs.find((x) => x.key === "noise")?.value;
  assert.deepEqual([noise(101), noise(200)], ["100dB（A）", undefined]);
});

test("supermaly n203: ô nén DP126LB 15.75:1 (mâu thuẫn 17.2:1 của 5 NCC, đổi top 30) bỏ riêng; ô khác giữ", () => {
  assert.ok(SRC("supermaly", 203).includes("| Power: 408.75KVA | Compression ratio：15.75:1"));
  const e = C.fromSupplier(J("./cn/supermaly.json")).find((x) => x.n === 203 && x.genset === "SN400GFK" && x.kind === "engine");
  assert.equal(e.model, "DP126LB");
  assert.ok(!e.specs.some((x) => x.key === "compr"));
  assert.equal(e.specs.find((x) => x.key === "disp").value, "11L");
});

test("weichai-heavy-machinery n334 / n335: bản mới thẳng cột, mã động cơ là ô cột 发动机型号", () => {
  const s = J("./cn/weichai-heavy-machinery.json"), recs = C.fromSupplier(s);
  const e = recs.filter((x) => x.n === 334 && x.kind === "engine").map((x) => [x.genset, x.model]);
  assert.deepEqual(e, [["WPGC1500B3", "6WH25LD1350-7.5"], ["WPGC2000B3", "6WH25LD1800-1"], ["WPG1200B36", "6WH25LD1350-7.2"], ["WPGC1500B36", "6WH25LD1620-9"]]);
  assert.ok(SRC("weichai-heavy-machinery", 334).includes("| WPGC1500B3 | 6WH25LD1350-7.5 | 97 | 4 | 1350/750 | 1500/1200 | 机械单体泵"));
  assert.equal(recs.filter((x) => x.n === 335 && x.kind === "engine").length, 4);
  // C1 (Khoa duyệt 15/12/2026): bỏ bản 28/10 lệch cột n120 / n121 (12 bản ghi: mã tổ máy đọc làm động cơ, mã động cơ làm đầu phát).
  assert.ok(!s.specTables.some((t) => t.n === 120 || t.n === 121) && !s.sources.some((x) => x.n === 120 || x.n === 121), "bản cũ đã bỏ");
  assert.ok(!recs.some((x) => /^WPG/.test(x.model) && x.n >= 334), "không mã tổ máy nào làm động cơ ở n334 / n335");
  // Mọi mã của bản cũ đều có ở bản mới, đúng vai: tổ máy WPG… / động cơ ?WH25LD…
  const kept = new Set(recs.filter((x) => x.n === 334 || x.n === 335).flatMap((x) => [`G ${x.genset}`, `E ${x.model}`]));
  for (const g of ["WPGC2000B3", "WPG1200B36", "WPGC1500B36", "WPGC2750B3", "WPGC1600B36", "WPGC2000B36"]) assert.ok(kept.has(`G ${g}`), g);
  for (const e of ["6WH25LD1800-1", "6WH25LD1350-7.2", "6WH25LD1620-9", "8WH25LD2450-1", "8WH25LD1800-7.2", "8WH25LD2200-9", "6WH25LD1350-7.5", "8WH25LD2000-7.5"]) assert.ok(kept.has(`E ${e}`), e);
});

test("welland-power n104: bản cào 13/12/2026, thêm 53WC1675B01", () => {
  const src = SRC("welland-power", 104);
  assert.ok(src.includes("Accessed: 2026-12-13"));
  const line = "| 53WC1675B01 | 1650 | 3 | 50 | Cummins | KTA50GS8 | None | TROP | Leroy Somer | LSA50.2L8 | View";
  assert.ok(src.includes(line));
  const e = C.fromSupplier(J("./cn/welland-power.json")).find((x) => x.genset === "53WC1675B01" && x.kind === "engine");
  assert.deepEqual([e.n, e.model, e.power, e.freq], [104, "KTA50GS8", { standby: { kVA: 1650 } }, 50]);
});
