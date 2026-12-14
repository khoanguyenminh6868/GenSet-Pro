// Gợi ý 8 cấu hình PR 3d (cờ GENBID_COMPOSED, Khoa 09/12/2026 "chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào"):
// dòng ứng viên không ghi đầu phát → prep đưa danh sách đầu phát đạt yêu cầu HSMT (cùng nguồn / thứ tự của cấu hình ghép) vào
// catalog.md + alt-fill.json; agent chọn và chấm; check giữ đầu phát đó với nhãn "đầu phát ghép", gap hỏi NCC, không "NCC trọn bộ".
// Import cả module (không import tên) để test chạy được trên main và ĐỎ ở chỗ thiếu hành vi, không chết ở bước import.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "./config-bot.mjs";

const withFlag = (on, fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = on ? "1" : "0"; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const rt = (model, volt, kVA, supplierId = "mk") => ({ part: "alternator", hz: 50, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId, n: 1001, model });
// Tờ hãng của đầu phát NCC chào ghi cấp cách điện H (NEED đòi H): không thì đầu phát đó "tờ không ghi cấp cách điện" và xếp sau tờ
// hãng ghi đủ (altSheetGate, IB2600603983).
const ins = (model, supplierId = "mk", n = 1001) => [model, [{ key: "insulation", value: "H", supplierId, n, model, lines: [] }]];
const RT = { alt: new Map([["OWN1", [rt("OWN1", 400, 120)]], ["OWN2", [rt("OWN2", 400, 90)]], ["LOW1", [rt("LOW1", 400, 50)]]]), attr: new Map([ins("OWN1"), ins("OWN2"), ins("LOW1")]) };
const NEED = { kva: 80, hz: 50, volts: [400], ins: "H", exc: [], sc: false, vreg: null, makes: [], equivalent: false, origin: null, site: null, model: "" };
const MAKER = { make: "Leroy-Somer", supplierId: "leroy-somer-fuzhou", n: 1003, url: "u", model: "TAL 044 B", kva: 85, label: "Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 400 V", lines: ["| TAL 044 B | 85"], options: [], unknown: [] };
const row = (supplierId, n, engine, alt, make = "Stamford", extra = {}) => ({ e: { key: engine, model: engine }, u: { supplierId, n, genset: `G-${supplierId}${n}`, line: `| G | ${engine} |${alt ? ` ${alt} |` : ""}` }, a: alt ? { key: alt, model: alt, make } : null, ruled: [], score: 10, ...extra });

test("PR 3d: altFillOf — dòng không ghi đầu phát nhận danh sách đầu phát đạt HSMT: NCC khác chào có tờ hãng chứng minh (kVA nhỏ trước), rồi tờ hãng", () => {
  assert.equal(typeof B.altFillOf, "function", "chưa có altFillOf");
  const top = [row("a", 1, "E1", null), row("b", 2, "E2", "OWN1"), row("c", 3, "E3", "OWN2"), row("d", 4, "E4", "LOW1")];
  const f = B.altFillOf({ top, rows: top, need: NEED, makerList: [MAKER], RT });
  // ghep-dau-phat-theo-dong: mỗi dòng mang mức kVA của nó và danh sách riêng (dòng mẫu không ghi công suất → mức HSMT).
  assert.deepEqual(f.targets.map(({ rank, supplierId, n, genset, engine, need }) => ({ rank, supplierId, n, genset, engine, need })), [{ rank: 1, supplierId: "a", n: 1, genset: "G-a1", engine: "E1", need: 80 }]);
  assert.deepEqual(f.targets[0].cands, f.cands.map((c) => c.model));
  // LOW1 (tờ hãng 50 < 80) không vào; OWN2 (90) trước OWN1 (120); tờ hãng sau cùng.
  assert.deepEqual(f.cands.map((c) => c.model), ["OWN2", "OWN1", "TAL 044 B"]);
  assert.deepEqual(f.cands[0].src, { kind: "catalog", supplierId: "c", n: 3, line: "| G | E3 | OWN2 |" });
  assert.equal(f.cands[2].src.kind, "maker"); assert.equal(f.cands[2].fromMaker, true);
  assert.match(f.cands[0].why, /^NCC c chào trên dòng động cơ E3; tờ hãng mk \[1001\]: 90 kVA ở cột .* ≥ 80 kVA$/);
  // Giới hạn: tối đa ALT_FILL_MAX (3), ghi tổng.
  const g = B.altFillOf({ top, rows: top, need: NEED, makerList: [MAKER], RT, max: 2 });
  assert.equal(g.cands.length, 2); assert.equal(g.total, 3);
  // Soát #1430: dành ít nhất một chỗ cho ứng viên tờ hãng khi có (OWN1 bị đẩy, không phải TAL 044 B).
  assert.deepEqual(g.cands.map((c) => c.model), ["OWN2", "TAL 044 B"]);
  const four = [...top, row("e", 5, "E5", "OWN3")], RT4 = { alt: new Map([...RT.alt, ["OWN3", [rt("OWN3", 400, 100)]]]), attr: new Map([...RT.attr, ins("OWN3")]) };
  assert.deepEqual(B.altFillOf({ top: four, rows: four, need: NEED, makerList: [MAKER], RT: RT4 }).cands.map((c) => c.model), ["OWN2", "OWN3", "TAL 044 B"]);
  // Không có tờ hãng: cả 3 chỗ cho NCC chào.
  assert.deepEqual(B.altFillOf({ top: four, rows: four, need: NEED, makerList: [], RT: RT4 }).cands.map((c) => c.model), ["OWN2", "OWN3", "OWN1"]);
  assert.match(B.altFillMd(g), /tối đa 2 mỗi dòng, ít nhất một chỗ cho datasheet hãng khi có \(có 3, bỏ 1\)/);
  // Không có dòng nào không ghi đầu phát (cả ngoài 30 dòng) → null (catalog.md không thêm mục). ghep-dau-phat-theo-dong: dòng ngoài
  // 30 dòng thiếu đầu phát → không target nhưng có danh sách chung.
  assert.equal(B.altFillOf({ top: top.slice(1), rows: top.slice(1), need: NEED, makerList: [MAKER], RT }), null);
  const out = B.altFillOf({ top: top.slice(1), rows: top, need: NEED, makerList: [MAKER], RT });
  assert.deepEqual(out.targets, []); assert.deepEqual(out.general, ["OWN2", "OWN1", "TAL 044 B"]);
});

test("PR 3d: altFillOf — hãng / xuất xứ HSMT đòi, 1 pha, không đọc được mức → bỏ / để trống kèm lý do", () => {
  const top = [row("a", 1, "E1", null), row("b", 2, "E2", "OWN1")];
  const lsOnly = B.altFillOf({ top, rows: top, need: { ...NEED, makes: ["Leroy-Somer"] }, makerList: [], RT });
  assert.deepEqual(lsOnly.cands, []);
  assert.match(lsOnly.why, /hãng Leroy-Somer.*\(bỏ: OWN1: hãng Stamford không phải hãng HSMT nêu \(Leroy-Somer\)\)/);
  // "tương đương" thì nhận hãng khác.
  assert.deepEqual(B.altFillOf({ top, rows: top, need: { ...NEED, makes: ["Leroy-Somer"], equivalent: true }, makerList: [], RT }).cands.map((c) => c.model), ["OWN1"]);
  // Xuất xứ: không rõ hãng → không nhận.
  const noMake = [row("a", 1, "E1", null), row("b", 2, "E2", "OWN1", "")];
  assert.match(B.altFillOf({ top: noMake, rows: noMake, need: { ...NEED, origin: { grp: "g7", basis: "brand" } }, makerList: [], RT }).why, /OWN1: không rõ hãng, HSMT đòi xuất xứ/);
  assert.match(B.altFillOf({ top, rows: top, need: NEED, makerList: [], RT, phase: 1 }).why, /1 pha/);
  assert.match(B.altFillOf({ top, rows: top, need: { ...NEED, kva: null }, makerList: [], RT }).why, /không đọc được mức kVA/);
  // Dòng bị luật candidates loại không làm nguồn đầu phát.
  const ruled = [row("a", 1, "E1", null), row("b", 2, "E2", "OWN1", "Stamford", { ruled: ["band"] })];
  assert.deepEqual(B.altFillOf({ top: ruled, rows: ruled, need: NEED, makerList: [], RT }).cands, []);
});

// check: makerAltFix với danh sách alt-fill.json của prep.
const CAP = { value: 80, unit: "kVA" };
const REQS = B.altReqsOf([{ item: "Đầu phát", requirement: "Công suất đầu phát liên tục 80 kVA tại 400V" }, { item: "Tần số", requirement: "50Hz" }]);
function fixture() {
  const u = { supplierId: "a", n: 1, genset: "G80", line: "| G80 | E1 |", power: { prime: { kVA: 80, kW: 64 } }, freq: 50 };
  const built = { engines: [{ key: "E1", model: "E1", uses: [u] }], alternators: [{ key: "OWN1", model: "OWN1", make: "Stamford" }] };
  const rowOf = (src) => (src?.supplierId === "a" && src?.n === 1 ? u : null);
  const config = (alternator) => ({ rank: 1, engine: { model: "E1", src: { kind: "catalog", supplierId: "a", n: 1, line: u.line } }, alternator, controller: { model: "DSE7320 MKII" },
    checks: [{ item: "Công suất đầu phát", part: "alternator", status: "met", sourceQuote: "| OWN1 | 400 | 120" }, { item: "Công suất", part: "genset", status: "met" }] });
  return { built, rowOf, config };
}
const OWN1 = { model: "OWN1", make: "Stamford", src: { kind: "catalog", supplierId: "b", n: 2, line: "| G | E2 | OWN1 |" }, sheet: { supplierId: "mk", n: 1001, label: "x", kva: 120, lines: [] } };
const TAL = { model: "TAL 044 B", make: "Leroy-Somer", src: { kind: "maker", supplierId: "leroy-somer-fuzhou", n: 1003, url: "u", lines: [] }, fromMaker: true, kva: 85, rating: "x", options: [], sheet: { supplierId: "leroy-somer-fuzhou", n: 1003, label: "x", kva: 85, lines: [] } };
const fix = (result, f, altFill, problems = [], on = true) => withFlag(on, () => B.makerAltFix(result, { RT, built: f.built, rowOf: f.rowOf, cap: CAP, problems, ...(altFill !== undefined ? { altFill } : {}) }));

test("PR 3d: check giữ đầu phát ghép agent chọn cho dòng không ghi đầu phát — nhãn, nguồn, gap hỏi NCC, không NCC trọn bộ, check của agent giữ; chạy lại y nguyên", () => {
  for (const pick of [OWN1, TAL]) {
    const f = fixture(), result = { requirements: REQS, configs: [f.config({ model: pick.model, make: pick.make, src: { ...pick.src } })] };
    fix(result, f, [OWN1, TAL]);
    const c = result.configs[0];
    assert.equal(c.alternator?.model, pick.model, `${pick.model}: đầu phát bị bỏ`);
    assert.equal(c.alternator.label, "Đầu phát ghép, NCC chưa ghi trên dòng chào");
    assert.equal(c.alternator.altFill.kind, pick.src.kind); assert.equal(c.alternator.altFill.supplierId, pick.src.supplierId);
    assert.deepEqual(c.alternator.altFill.sheet, pick.sheet);
    assert.ok(c.gaps.some((g) => new RegExp(`^Đầu phát ${pick.model} ghép theo .*NCC chưa ghi: cần NCC xác nhận chào và lắp ghép`).test(g)), c.gaps.join(" / "));
    assert.equal(c.checks.length, 2);
    assert.equal(B.wholeSupplier({ ...c, controller: { model: "DSE7320 MKII", src: { kind: "catalog" } } }), false);
    const once = JSON.stringify(result.configs);
    fix(result, f, [OWN1, TAL]);
    assert.equal(JSON.stringify(result.configs), once, "chạy lại với danh sách");
    fix(result, f, undefined);
    assert.equal(JSON.stringify(result.configs), once, "chạy lại kết quả đã lưu (không có alt-fill.json)");
  }
});

test("PR 3d: không có trong danh sách / dòng đã ghi đầu phát / cờ tắt → như PR 3 (đầu phát tờ hãng bị trả về, không nhãn)", () => {
  const f = fixture();
  const other = { requirements: REQS, configs: [f.config({ model: "TAL 046 A", make: "Leroy-Somer", src: { kind: "maker", supplierId: "leroy-somer-fuzhou", n: 1004 } })] }, problems = [];
  fix(other, f, [OWN1], problems);
  assert.ok(problems.some((p) => /đầu phát theo tờ hãng chỉ ở cấu hình ghép/.test(p)));
  // ghep-dau-phat-bo-trong (điều phối 14/12/2026): đầu phát agent đặt ngoài danh sách bị trả về → dòng không ghi đầu phát → code tự ghép
  // ứng viên đầu tiên của danh sách đạt kVA của cấu hình (OWN1 120 kVA ≥ 80 kVA dòng chào), như khi agent để trống.
  assert.equal(other.configs[0].alternator?.model, "OWN1");
  assert.equal(other.configs[0].alternator.altFill.byCode, true);
  // Cờ tắt: makerAltFix y như trước (không nhãn ghép).
  const off = { requirements: REQS, configs: [f.config({ model: "OWN1", make: "Stamford", src: { ...OWN1.src } })] };
  fix(off, f, [OWN1], [], false);
  assert.ok(!off.configs[0].alternator?.altFill && !off.configs[0].alternator?.label);
  // Dòng chào ghi đầu phát: không gắn nhãn ghép.
  const g = fixture();
  g.built.engines[0].uses[0].other = "OWN1";
  const r = { requirements: REQS, configs: [g.config({ model: "OWN1", make: "Stamford", src: { kind: "catalog", supplierId: "a", n: 1 } })] };
  fix(r, g, [OWN1]);
  assert.ok(!r.configs[0].alternator.altFill);
});

test("PR 3d: altFillMd — mục catalog.md có dòng không ghi đầu phát, json ứng viên, và lý do khi không có ứng viên", () => {
  const top = [row("a", 1, "E1", null), row("b", 2, "E2", "OWN1")];
  const md = B.altFillMd(B.altFillOf({ top, rows: top, need: NEED, makerList: [MAKER], RT }));
  assert.match(md, /^## Đầu phát ghép cho dòng NCC không ghi đầu phát .* — 2 ứng viên/);
  assert.match(md, /- #1 G-a1 \/ E1 \(a \[1\]\) — cần ≥ 80 kVA \(dòng không ghi công suất, theo mức HSMT\): Đ1 OWN1, Đ2 TAL 044 B/);
  assert.match(md, /### Đ1: OWN1 \(Stamford\)/);
  assert.match(md, /"src":\{"kind":"catalog","supplierId":"b","n":2/);
  const none = B.altFillMd(B.altFillOf({ top, rows: top, need: { ...NEED, makes: ["Mecc Alte"] }, makerList: [], RT }));
  assert.match(none, /Không có ứng viên: không đầu phát nào được tờ hãng chứng minh đạt 80 kVA, 50 Hz, 3 pha, 400 V, hãng Mecc Alte/);
});

// Soát #1409 L1 (điều phối 09/12/2026: 3d thay 3c): lượt chạy lại của check() PR 3c không kiểm bản điền MỚI (#1 bị loại → lượt 2 điền #2,
// chưa ai kiểm "đạt"). 3d bỏ hẳn đường điền-sau-check: makerAltFix không bao giờ tự điền đầu phát cho dòng không ghi, kể cả khi được truyền
// `rowFill` của 3c. Ca dựng theo báo cáo soát: hai cấu hình cùng động cơ + cùng dòng chào, dòng khác của chính NCC ghi OWN1 cho cùng tổ máy.
test("PR 3d (soát #1409 L1): không còn đường điền đầu phát sau check — lượt chạy lại không điền cấu hình khác", () => {
  const u = { supplierId: "a", n: 1, genset: "G80", line: "| G80 | E1 |", power: { prime: { kVA: 80, kW: 64 } }, freq: 50 };
  const o = { supplierId: "a", n: 2, genset: "G80", line: "| G80 | E1 | OWN1 |", other: "OWN1", power: { prime: { kVA: 80, kW: 64 } }, freq: 50 };
  const built = { engines: [{ key: "E1", model: "E1", uses: [u, o] }], alternators: [{ key: "OWN1", model: "OWN1", make: "Stamford" }] };
  const rowOf = (src) => (src?.supplierId === "a" && src?.n === 1 ? u : null);
  const cfg = (rank) => ({ rank, engine: { model: "E1", src: { kind: "catalog", supplierId: "a", n: 1, line: u.line } }, alternator: null, checks: [] });
  const run = (reject) => { const result = { requirements: REQS, configs: [cfg(1), cfg(2)] }; withFlag(true, () => B.makerAltFix(result, { RT, built, rowOf, cap: CAP, problems: [], rowFill: { reject, tried: [] } })); return result.configs.map((c) => c.alternator?.model || null); };
  // Lượt 1 và lượt chạy lại (bản điền của #1 bị loại): không cấu hình nào được điền.
  assert.deepEqual(run(new Map()), [null, null]);
  assert.deepEqual(run(new Map([["1|E1|a|1||OWN1", "chưa đạt 1 yêu cầu đầu phát"]])), [null, null]);
});

// Soát #1430 L1: số in trên tờ và số sau suy giảm theo hiện trường ghi riêng (603983: tờ 810 kVA, × 0,97 = 785,7 kVA). Hệ số đọc từ tờ
// thật stamford-avk-china [1021] ("3% for every 5°C … exceeds 40°C").
test("PR 3d (soát #1430 L1): ứng viên có suy giảm hiện trường — câu và `sheet` giữ số của tờ, số suy giảm ghi riêng kèm hệ số", () => {
  const st = { ...rt("S6X", 400, 810, "stamford-avk-china"), n: 1021 };
  const RTs = { alt: new Map([["S6X", [st]]]), attr: new Map([ins("S6X", "stamford-avk-china", 1021)]) }, top = [row("a", 1, "E1", null), row("b", 2, "E2", "S6X")];
  const f = B.altFillOf({ top, rows: top, need: { ...NEED, kva: 750, site: { temp: 45 } }, makerList: [{ ...MAKER, kva: 800, derated: 776, derate: { f: 0.97 } }], RT: RTs });
  const [o, m] = f.cands;
  assert.equal(o.model, "S6X");
  assert.equal(o.sheet.kva, 810); assert.equal(o.sheet.derated, 785.7); assert.equal(o.sheet.derate, 0.97);
  assert.match(f.cands.length && B.altFillMd(f), /810 kVA ở cột [^;]*, 785,7 kVA sau suy giảm theo hiện trường HSMT \(hệ số 0\.97 của hãng\) ≥ 750 kVA/);
  assert.equal(m.sheet.kva, 800); assert.equal(m.sheet.derated, 776);
  assert.match(B.altFillMd(f), /800 kVA ở cột [^;]*, 776 kVA sau suy giảm theo hiện trường HSMT \(hệ số 0\.97 của hãng\)/);
});
