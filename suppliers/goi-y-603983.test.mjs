// node --test suppliers/goi-y-603983.test.mjs — Gói IB2600603983 (Khoa 11/12/2026): "vì sao gợi ý đầu phát Leroy-Somer TAL-A49-B thay vì
// LSA 49.3 M8". Cờ GENBID_COMPOSED bật: đầu phát NCC khác chào (altPoolOf) chỉ được xét kVA / Hz / pha / điện áp, TAL-A49-B (750 kVA, nhỏ
// nhất) đứng trước LSA 49.3 M8 dù tờ hãng [1006] ghi ngắn mạch "2.7 In: 5 seconds" (HSMT đòi 300 % / 10 s) và không ghi suy giảm ở
// 45 °C. Thêm vào đó code đọc ngắn mạch (scLow) không thấy câu đó vì PDF tách nó qua hai ô bảng. Hồ sơ thật leroy-somer-fuzhou +
// stamford-avk-china, cùng IB_REQS của dau-phat-hang.test.mjs.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
process.env.GENBID_COMPOSED = "1";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { altNeedOf, makerAlts, sourceRatings, ratingsFor, altFit, altPoolOf, altGateOf, altSheetGate, altFillOf, composeConfigs } from "./config-bot.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const rec = (id) => JSON.parse(fs.readFileSync(path.join(here, "cn", `${id}.json`), "utf8"));
const makers = [rec("leroy-somer-fuzhou"), rec("stamford-avk-china")];
const RT = sourceRatings(makers);
const IB_REQS = [
  { code: "power_prime", requirement: "Liên tục ≥ 700 kVA; tối đa ≥ 770 kVA; hệ số công suất ≥ 0,8", quote: "Công suất liên tục | kVA | ≥ 700", part: "genset" },
  { code: "frequency", requirement: "380/220 V; 50 Hz; ≤ 1.500 vòng/phút", part: "genset" },
  { code: "voltage", requirement: "220/380 – 230/400 V; 3 pha – 4 dây", quote: "3 pha – 4 dây", part: "genset" },
  { code: "alt_power", item: "Công suất đầu phát", requirement: "Định mức ≥ 750 / 600 kVA/kWm; dự phòng ≥ 825 / 660 kVA/kWm", quote: "Công suất định mức | kVA/kWm | ≥ 750 / 600", part: "alternator" },
  { code: "alt_insulation", item: "Cấp cách điện", requirement: "Cấp H", quote: "Cấp cách điện | Cấp H", part: "alternator" },
  { code: "alt_vreg", item: "Ổn định điện áp", requirement: "Bảng thông số ghi ≤ ± 0,5% Udm; mục B.II.1.3 ghi ≤ ±1,5%Udm khi chuyển tải 0–100%Pđm", quote: "Dao động điện áp | ≤ ± 0,5% Udm", part: "alternator" },
  { code: "alt_short_circuit", item: "Dòng ngắn mạch duy trì (300% / 10 s)", requirement: "300% (3 IN) trong 10 giây", quote: "300% (3 IN) trong 10 giây", part: "alternator" },
  { code: "alt_origin", item: "Xuất xứ đầu phát", requirement: "Nhà sản xuất/nhãn hiệu thuộc nhóm nước G7, EU; mới 100%", quote: "Nhóm các nước khối G7, EU", part: "alternator" },
];
const need = altNeedOf(IB_REQS, { cap: { value: 700, unit: "kVA" }, hsmtText: "Tần số | Hz | 50\nNhiệt độ môi trường lớn nhất | 45oC" });
const fit = (m) => altFit(RT, need, m);
// Dòng NCC: hai NCC chào TAL-A49-B và LSA 49.3 M8 trên động cơ khác; NCC "z" có dòng 6M31G825/5 không ghi đầu phát.
const row = (sid, n, engine, alt) => ({ e: { key: engine, model: engine, make: "Baudouin" }, u: { supplierId: sid, n, genset: `G-${sid}${n}`, line: `| G | ${engine} |${alt ? ` ${alt} |` : ""}` }, a: alt ? { key: alt, model: alt, make: "Leroy-Somer" } : null, ruled: [], score: 100 });
const ROWS = [row("x", 101, "6M33G880/5", "TAL-A49-B"), row("y", 102, "6M33G1000/5", "LSA 49.3 M8"), row("z", 103, "6M31G825/5", null)];

test("scLow: tờ TAL-A49 [1006] tách \"Short-circuit | current\" qua hai ô vẫn đọc ra 2,7 In / 5 s", () => {
  const low = ratingsFor(RT.attr, "TAL-A49-B").find((a) => a.key === "scLow");
  assert.deepEqual(low?.value, { pct: 270, s: 5 });
  assert.equal(ratingsFor(RT.attr, "LSA 49.3 M8").some((a) => a.key === "scLow"), false);
});

test("altSheetGate: TAL-A49-B bị loại (ngắn mạch 2,7 In / 5 s < 300 % / 10 s); LSA 49.3 M8 chứng minh mọi điểm", () => {
  const t = altSheetGate(RT, need, "TAL-A49-B", null, fit("TAL-A49-B").derateMissing || null, { insAlways: false });
  assert.match(t.out, /ngắn mạch 2,7 In \/ 5 s, HSMT đòi 300 % \/ 10 s/);
  const m = altSheetGate(RT, need, "LSA 49.3 M8", null, fit("LSA 49.3 M8").derateMissing || null, { insAlways: false });
  assert.equal(m.out, null); assert.deepEqual(m.unknown, []);
});

test("altPoolOf: đầu phát NCC chào qua cùng điều kiện tờ hãng — TAL-A49-B ra khỏi pool, LSA 49.3 M8 còn", () => {
  assert.equal(fit("TAL-A49-B").state, "ok"); // kVA ở cột 40 °C đủ: trước bản sửa chỉ xét đến đây
  const dropped = [], pool = altPoolOf(ROWS, fit, altGateOf(RT, need), dropped);
  assert.deepEqual(pool.map((p) => p.r.a.model), ["LSA 49.3 M8"]);
  assert.match(dropped.join("\n"), /^TAL-A49-B: tờ hãng ghi ngắn mạch/);
  // Không gate (hành vi cũ): TAL-A49-B đứng đầu vì kVA nhỏ nhất.
  assert.equal(altPoolOf(ROWS, fit)[0].r.a.model, "TAL-A49-B");
});

test("composeConfigs IB2600603983: cấu hình ghép của 6M31G825/5 lấy LSA 49.3 M8, không lấy TAL-A49-B", () => {
  const makerList = makerAlts(makers, RT, need);
  const r = composeConfigs({ rows: ROWS, top: ROWS, RT, need, makerList, suppliers: [{ id: "x" }, { id: "y" }, { id: "z" }] });
  const c = r.configs.find((x) => x.engine.model === "6M31G825/5");
  assert.ok(c, "không có cấu hình ghép cho 6M31G825/5");
  assert.equal(c.alternator.model, "LSA 49.3 M8");
  assert.ok(r.configs.every((x) => x.alternator.model !== "TAL-A49-B"));
});

test("altFillOf IB2600603983: dòng 6M31G825/5 không ghi đầu phát nhận LSA 49.3 M8 trước, không có TAL-A49-B", () => {
  const makerList = makerAlts(makers, RT, need);
  const f = altFillOf({ top: ROWS, rows: ROWS, need, makerList, RT });
  assert.equal(f.cands[0].model, "LSA 49.3 M8");
  assert.ok(f.cands.every((c) => c.model !== "TAL-A49-B"));
});
