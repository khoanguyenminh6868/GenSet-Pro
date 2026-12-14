// node --test suppliers/*.test.mjs — điểm thông số chuẩn ở bước chọn ứng viên (diem-thong-so-chuan, Khoa 14/12/2026 "Làm hết đi. và thêm
// độ ồn vào datasheet chuẩn, nhưng khoan hãy tính điểm độ ồn"): spec-wants.mjs + candidates(), cờ GENBID_SPEC_POINTS; độ ồn ở catalog.js.
import test from "node:test";
import assert from "node:assert/strict";
import * as SW from "./spec-wants.mjs";
import { candidates, hintsOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;

test("đọc yêu cầu HSMT theo dòng", () => {
  const w = SW.wantsOf([
    "Động cơ: Kiểu điều tốc | Điện tử",
    "Đầu phát: Cấp cách điện | Cấp H",
    "Đầu phát điện: Cấp bảo vệ | IP23",
    "Vỏ chống ồn: cấp bảo vệ vỏ ≥ IP54",
    "Kích từ: Tự kích từ, máy phát nam châm vĩnh cửu (PMG)",
    "Động cơ: Hệ thống nạp khí | Turbo tăng áp",
    "Đầu phát: Dao động điện áp ở chế độ xác lập | ≤ ±1%",
    "Dao động điện áp/tần số | ≤ ±1,5% / 5%",
  ].join("\n"));
  assert.deepEqual(w, { governor: "e", insulation: { cls: "H", min: false }, ip: "23", excitation: ["pmg"], aspiration: "turbo", avr: 1 });
});
test("yêu cầu không rõ hay hai câu trái nhau: không xét", () => {
  assert.deepEqual(SW.wantsOf("Động cơ: Cơ cấu điều tốc | Cơ khí hoặc điện tử"), {});
  assert.deepEqual(SW.wantsOf("Kích từ: PMG hoặc tự kích từ"), {});
  assert.deepEqual(SW.wantsOf("Cấp cách điện | Cấp H\nCách điện cấp F"), {});
  assert.deepEqual(SW.wantsOf("Dây dẫn bọc cách điện XLPE/PVC"), {});
  assert.deepEqual(SW.wantsOf("Bảo dưỡng: kiểm tra bộ điều tốc điện tử"), {});
  assert.deepEqual(SW.wantsOf("Động cơ: Tối thiểu loại Turbo tăng áp").aspiration, "turbo");
  assert.deepEqual(SW.wantsOf("Cấp cách điện ≥ cấp H").insulation, { cls: "H", min: true });
});
test("so giá trị nguồn", () => {
  assert.equal(SW.fitOf("governor", "e", "Electronic"), true);
  assert.equal(SW.fitOf("governor", "e", "Mechanical"), false);
  assert.equal(SW.fitOf("governor", "e", "Mechanical/ Electrical"), null);
  assert.equal(SW.fitOf("insulation", { cls: "H", min: false }, "Class H"), true);
  assert.equal(SW.fitOf("insulation", { cls: "H", min: false }, "F"), false);
  assert.equal(SW.fitOf("ip", "23", "IP23"), true);
  assert.equal(SW.fitOf("ip", "23", "IP21"), false);
  assert.equal(SW.fitOf("ip", "23", "IP44"), true);
  assert.equal(SW.fitOf("excitation", ["pmg"], "SHUNT"), false);
  assert.equal(SW.fitOf("excitation", ["pmg"], "PMG"), true);
  assert.equal(SW.fitOf("excitation", ["pmg", "arep"], "AREP / PMG"), true);
  assert.equal(SW.fitOf("excitation", ["pmg"], "Brushless"), null);
  assert.equal(SW.fitOf("aspiration", "turbo", "Turbocharged & Aftercooled"), true);
  assert.equal(SW.fitOf("aspiration", "turbo", "Natural"), false);
  assert.equal(SW.fitOf("avr", 1, "±0.5%"), true);
  assert.equal(SW.fitOf("avr", 1, "+/- 1.0"), true);
  assert.equal(SW.fitOf("avr", 0.5, "±1%"), false);
});
test("phán theo mọi nguồn", () => {
  assert.equal(SW.verdictOf([]), "none");
  assert.equal(SW.verdictOf([true, null]), "met");
  assert.equal(SW.verdictOf([false, false]), "not_met");
  assert.equal(SW.verdictOf([true, false]), "unclear");
  assert.equal(SW.verdictOf([false, null]), "unclear");
});

// candidates(): một bảng, ba NCC cùng cỡ, khác điều tốc / cách điện.
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | Governor | Insulation |";
const sup = (id, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [H], rows }] });
const list = [
  sup("dien-tu", ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | Electronic | H |"]),
  sup("co-khi", ["| b-1 | 750 | 600 | QSK23-G2 | S5L1D-H41 | Mechanical | H |"]),
  sup("trong", ["| c-1 | 750 | 600 | S6R2-PTAA | S5L1D-H41 | - | - |"]),
];
const free = (text) => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const run = (hints, flag) => {
  const old = process.env.GENBID_SPEC_POINTS;
  process.env.GENBID_SPEC_POINTS = flag;
  try { return candidates(C.build(list), { value: 700, unit: "kVA" }, hints, { suppliers: list }); } finally { if (old == null) delete process.env.GENBID_SPEC_POINTS; else process.env.GENBID_SPEC_POINTS = old; }
};
const byId = (r) => Object.fromEntries(r.all.map((x) => [x.u.supplierId, x]));

test("candidates: điều tốc đạt +40, mọi nguồn không đạt -300 (không loại), không nguồn: cần xác nhận", () => {
  const h = free("Động cơ: Kiểu điều tốc | Điện tử"), off = byId(run(h, "0")), on = byId(run(h, "1"));
  assert.equal(on["dien-tu"].score - off["dien-tu"].score, 40);
  assert.equal(on["co-khi"].score - off["co-khi"].score, -300);
  assert.equal(on.trong.score, off.trong.score);
  assert.ok(on["co-khi"].why.some((w) => w.includes("HSMT yêu cầu điện tử")));
  assert.ok(on.trong.why.some((w) => w.startsWith("cần xác nhận:") && w.includes("điều tốc")));
  assert.deepEqual(on["co-khi"].ruled, []);
  assert.ok(run(h, "1").top.some((x) => x.u.supplierId === "co-khi"), "dòng trừ điểm vẫn là ứng viên");
});
test("cờ tắt (GENBID_SPEC_POINTS=0): điểm y như trước, không ghi chú mới", () => {
  const off = byId(run(free("Động cơ: Kiểu điều tốc | Điện tử"), "0")), none = byId(run(free("Điện áp 380 V"), "1"));
  for (const id of ["dien-tu", "co-khi", "trong"]) assert.equal(off[id].score, none[id].score);
  assert.ok(!off["co-khi"].why.some((w) => w.includes("điều tốc")));
});
test("candidates: tỉ số nén ≥ thoả ở mọi nguồn +60", () => {
  const T = "| Model | Prime kVA | Prime kW | Engine | Alternator | Compression ratio |";
  const l2 = [{ id: "nen", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [T], rows: ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 15.0:1 |"] }] }];
  const h = free("Tỉ số nén | ≥ 14:1");
  const go = (flag) => { process.env.GENBID_SPEC_POINTS = flag; try { return candidates(C.build(l2), { value: 700, unit: "kVA" }, h, { suppliers: l2 }).all[0]; } finally { delete process.env.GENBID_SPEC_POINTS; } };
  const a = go("0"), b = go("1");
  assert.equal(b.score - a.score, 60);
  assert.ok(b.why.some((w) => w.includes("đạt HSMT")));
});

test("độ ồn: nhãn có mức tải là độ ồn, không là tiêu hao; ô số dính dB(A) không là mã; độ ồn động cơ không là của tổ máy", () => {
  assert.equal(C.specKey("Noise Level @75% Load @7m"), "noise");
  assert.equal(C.specKey("Engine Noise @1m 100% Load"), null);
  assert.equal(C.specKey("Diesel engine noise (Acoustic power level) (dB(A))"), null);
  assert.equal(C.specKey("Fuel consumption 75% load"), "fuel75");
  assert.equal(C.specKey("Noise level （ @7m ）"), "noise");
  const s = { id: "nz", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator | Noise level dB(A)@7m |"], rows: ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 95dB(A) |"] }] };
  const u = C.build([s]).engines.flatMap((e) => e.uses)[0];
  assert.ok(u.specs.some((f) => f.key === "noise" && f.value === "95dB(A)"), JSON.stringify(u.specs));
});

// diem-hsmt-2 (Khoa 14/12/2026 "ok làm cả 3"; IB2600626251).
test("hãng ở dòng thiết bị đóng cắt / tủ điện không là hãng động cơ", () => {
  const h = hintsOf("Chương V. Yêu cầu kỹ thuật\nCB bảo vệ điện áp đầu ra: MCCB 3 pha, chất lượng tương đương sản phẩm của các hãng: Mitsubishi, Schneider, Clipsal, LS");
  assert.ok(!h.engineMakes.includes("Mitsubishi"), h.engineMakes.join());
  const pdf = hintsOf("Chương V. Yêu cầu kỹ thuật\n                               phẩm của các hãng: Mitsubishi, Schneider,");
  assert.ok(!pdf.engineMakes.includes("Mitsubishi"));
  assert.ok(hintsOf("Chương V. Yêu cầu kỹ thuật\nĐộng cơ: Mitsubishi hoặc tương đương").engineMakes.includes("Mitsubishi"));
});
test("hút khí tự nhiên: đọc thành na, nguồn tăng áp không đạt", () => {
  assert.equal(SW.wantsOf("8 Hệ thống nạp khí Hút khí tự nhiên").aspiration, "na");
  assert.equal(SW.wantsOf("Nạp khí: tăng áp hoặc hút khí tự nhiên").aspiration, undefined);
  assert.equal(SW.fitOf("aspiration", "na", "Turbocharged and intercooled"), false);
  assert.equal(SW.fitOf("aspiration", "na", "Natural"), true);
  assert.equal(SW.wantText("aspiration", "na"), "hút khí tự nhiên");
});
test("tỉ số nén ≥: dòng có số đạt (không trượt mục nào) đứng trên dòng chưa rõ số dù điểm thấp hơn", () => {
  const T = "| Model | Prime kVA | Prime kW | Engine | Alternator | Compression ratio | Governor |";
  const l3 = [
    { id: "nen-dat", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [T], rows: ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 19.5:1 | - |"] }] },
    { id: "chua-ro", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [T], rows: ["| b-1 | 750 | 600 | QSK23-G2 | S5L1D-H41 | - | Electronic |"] }] },
    { id: "nen-dat-co-khi", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [T], rows: ["| c-1 | 750 | 600 | S6R2-PTAA | S5L1D-H41 | 20:1 | Mechanical |"] }] },
  ];
  const h = free("Tỉ số nén | ≥ 19:1\nĐộng cơ: Kiểu điều tốc | Điện tử");
  const go = (flag) => { process.env.GENBID_SPEC_POINTS = flag; try { return candidates(C.build(l3), { value: 700, unit: "kVA" }, h, { suppliers: l3 }).top.map((x) => x.u.supplierId); } finally { delete process.env.GENBID_SPEC_POINTS; } };
  const on = go("1");
  assert.equal(on[0], "nen-dat");
  assert.ok(on.indexOf("chua-ro") < on.indexOf("nen-dat-co-khi"), on.join());
});
