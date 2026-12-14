// ghep-dau-phat-theo-dong (Khoa duyệt 14/12/2026 qua điều phối; xếp chồng trên ghep-dau-phat-bo-trong): danh sách đầu phát ghép THEO TỪNG
// dòng (mức kVA = max(HSMT, công suất của chính dòng)), dòng chỉ ghi kW quy đổi theo cosφ chỉ để chọn, dòng ngoài 30 dòng có danh sách chung.
// IB2600626251 #6: aosif n104 "| AD46 | 43/34 | 46/37 | DP024CAP | 9.1 | 4 | 2.4 |" (prime 43 kVA) trước chỉ nhận ứng viên 40 kVA của danh sách
// chung. Dòng dữ liệu là của NCC; yêu cầu HSMT ở đây là chữ tổng hợp.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "./config-bot.mjs";

const withOn = (fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = "1"; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const rt = (model, kVA, supplierId = "mk") => [380, 400].map((volt) => ({ part: "alternator", hz: 50, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId, n: 1001, model }));
const ins = (model) => [model, [{ key: "insulation", value: "H", supplierId: "mk", n: 1001, model, lines: [] }]];
const RT = { alt: new Map([["A40", rt("A40", 40)], ["A45", rt("A45", 45)], ["A60", rt("A60", 60)], ["M41", rt("M41", 41, "ls")], ["M50", rt("M50", 50, "ls")]]), attr: new Map([ins("A40"), ins("A45"), ins("A60")]) };
const NEED = { kva: 40, hz: 50, volts: [380, 400], ins: "H", exc: [], sc: false, vreg: null, makes: [], equivalent: false, origin: null, site: null, model: "", phase: 3 };
const maker = (model, kva) => ({ make: "Leroy-Somer", supplierId: "ls", n: 1001, url: "u", model, kva, label: "Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 380 / 400 V", lines: [`| ${model} | ${kva}`], options: [], unknown: [] });
const row = (supplierId, n, engine, alt, power, extra = {}) => ({ e: { key: engine, model: engine }, u: { supplierId, n, genset: `G-${supplierId}${n}`, line: `| G | ${engine} |${alt ? ` ${alt} |` : ""}`, power, ...extra }, a: alt ? { key: alt, model: alt, make: "Stamford" } : null, ruled: [], score: 10 });
const DP = row("aosif", 104, "DP024CAP", null, { prime: { kVA: 43, kW: 34 }, standby: { kVA: 46, kW: 37 } });
DP.u.line = "| AD46 | 43/34 | 46/37 | DP024CAP | 9.1 | 4 | 2.4 |"; DP.u.genset = "AD46";
const YM = row("elitech-power", 10576, "4TNV98", null, { rated: { kVA: 40 } });
const KW = row("k", 7, "EKW", null, { prime: { kW: 44 } });
const OFF = [row("b", 2, "E2", "A40", { prime: { kVA: 40 } }), row("c", 3, "E3", "A45", { prime: { kVA: 45 } }), row("d", 4, "E4", "A60", { prime: { kVA: 60 } })];
const fill = (top, rows = top, more = {}) => B.altFillOf({ top, rows, need: NEED, makerList: [maker("M41", 41)], makerAt: (kva) => [maker("M41", 41), maker("M50", 50)].filter((m) => m.kva >= kva - 0.5), RT, ...more });

test("altFillOf: mỗi dòng một danh sách đủ công suất của CHÍNH dòng; dòng ≤ mức HSMT giữ danh sách cũ", () => {
  const f = fill([YM, DP, KW, ...OFF]);
  const by = new Map(f.targets.map((t) => [t.engine, t]));
  // 4TNV98 (40 kVA không ghi mức): mức HSMT 40 → danh sách y như trước (NCC chào nhỏ nhất trước, một chỗ tờ hãng).
  assert.equal(by.get("4TNV98").need, 40);
  assert.deepEqual(by.get("4TNV98").cands, ["A40", "A45", "M41"]);
  // DP024CAP prime 43: A40 / M41 không đủ; A45, A60 (NCC chào) + M50 (tờ hãng ở mức 43, makerAt).
  assert.equal(by.get("DP024CAP").need, 43);
  assert.match(by.get("DP024CAP").kvaWhy, /công suất liên tục của dòng 43 kVA/);
  assert.deepEqual(by.get("DP024CAP").cands, ["A45", "A60", "M50"]);
  // Dòng chỉ ghi 44 kW (3 pha): 55 kVA theo cosφ 0,8 → A60 + M? (M50 < 55: không) → chỉ A60.
  assert.equal(by.get("EKW").need, 55);
  assert.deepEqual(by.get("EKW").conv, { kW: 44, pf: 0.8, fromRow: false });
  assert.deepEqual(by.get("EKW").cands, ["A60"]);
  // alt-fill.json: hợp mọi danh sách; `rows` ghi thứ tự của từng dòng.
  const A45 = f.cands.find((c) => c.model === "A45");
  assert.deepEqual(A45.rows, { [B.altRowKey(YM.u, "4TNV98")]: 1, [B.altRowKey(DP.u, "DP024CAP")]: 0 });
  assert.deepEqual(f.general, ["A40", "A45", "M41"]);
  const md = B.altFillMd(f);
  assert.match(md, /- #2 AD46 \/ DP024CAP \(aosif \[104\]\) — cần ≥ 43 kVA \(công suất liên tục của dòng 43 kVA\): Đ\d A45, Đ\d A60, Đ\d M50/);
  assert.match(md, /cần ≥ 55 kVA \(dòng chỉ ghi 44 kW \(liên tục\), quy đổi theo cosφ 0,8 = 55 kVA, chỉ để chọn đầu phát\)/);
  assert.match(md, /Dòng khác không ghi đầu phát \(ngoài 30 dòng trên\): danh sách chung/);
  assert.doesNotMatch(md, /"rows"/);
  // Hai dòng trên mức HSMT (43, 44 kVA) cùng nhận M50 dựng lại từ makerAt: alt-fill.json chỉ một mục M50, `rows` ghi cả hai dòng.
  const E44 = row("e", 5, "E44", null, { prime: { kVA: 44 } }), h = fill([DP, E44, ...OFF]);
  assert.equal(new Set(h.cands.map((c) => c.model)).size, h.cands.length, h.cands.map((c) => c.model).join(", "));
  assert.deepEqual(Object.keys(h.cands.find((c) => c.model === "M50").rows).length, 2);
});

test("altFillOf: dòng 1 pha chỉ ghi kW → không quy đổi, không ứng viên; dòng ngoài 30 dòng → danh sách chung", () => {
  const one = row("p", 9, "E1P", null, { prime: { kW: 30 } }, { genset: "G-1P" });
  const f = fill([one, ...OFF]);
  assert.deepEqual(f.targets[0].cands, []); assert.match(f.targets[0].why, /máy 1 pha: không quy đổi/);
  // Mọi dòng top đều ghi đầu phát, dòng ngoài top (DP024CAP) không ghi → không target, vẫn có danh sách chung.
  const g = fill(OFF, [...OFF, DP]);
  assert.deepEqual(g.targets, []); assert.deepEqual(g.general, ["A40", "A45", "M41"]);
});

test("check (altAuto): dòng có danh sách riêng thử theo thứ tự đó; dòng ngoài 30 dòng thử danh sách chung ở công suất của chính dòng", () => {
  const f = fill([YM, DP, KW, ...OFF]), list = f.cands.map(({ why, ...c }) => c);
  const u = { ...DP.u }, built = { engines: [{ key: "DP024CAP", model: "DP024CAP", uses: [u] }], alternators: [] };
  const cfg = () => ({ rank: 6, engine: { model: "DP024CAP", src: { kind: "catalog", supplierId: "aosif", n: 104, line: u.line } }, alternator: null, checks: [], gaps: [] });
  const run = (L, uu = u) => { const r = { requirements: B.altReqsOf([{ item: "Đầu phát", requirement: "Công suất liên tục ≥ 40 kVA" }, { item: "Tần số", requirement: "50 Hz" }, { item: "Điện áp", requirement: "380/220V – 400/230V" }]), configs: [cfg()] };
    withOn(() => B.makerAltFix(r, { RT, built: { ...built, engines: [{ ...built.engines[0], uses: [uu] }] }, rowOf: () => uu, cap: { value: 40, unit: "kVA" }, problems: [], altFill: L })); return r.configs[0]; };
  // Danh sách riêng của DP024CAP: A45 trước (dù danh sách chung đặt A40 đầu).
  assert.equal(run(list).alternator?.model, "A45");
  // Dòng không có trong `rows` (ngoài 30 dòng): danh sách theo thứ tự tệp, chỉ ứng viên đủ 43 kVA → A45.
  const out = { ...u, n: 999 };
  assert.equal(run(list, out).alternator?.model, "A45");
  // Lũy đẳng.
  const c1 = run(list), r = { configs: [c1] };
  assert.equal(c1.alternator.altFill.kva, 43);
});
