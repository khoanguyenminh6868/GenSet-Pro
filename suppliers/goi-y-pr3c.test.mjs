// Gợi ý 8 cấu hình PR 3c (cờ GENBID_COMPOSED, Khoa 09/12/2026 "Thêm vào đầu phát nếu biết chính xác đầu phát đạt yêu cầu"):
// cấu hình NCC có dòng không ghi đầu phát được điền đầu phát mà dòng KHÁC của chính NCC ghi cho cùng tổ máy + động cơ (đúng một
// ứng viên); còn yêu cầu đầu phát chưa đạt thì check() để trống như PR 3.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import { makerAltFix, altReqsOf, rowFillOf, rowFillOpen, rowFillRestore, wholeSupplier } from "./config-bot.mjs";

const withFlag = (on, fn) => { const was = process.env.GENBID_COMPOSED; if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const rt = (model, volt, kVA) => ({ part: "alternator", hz: 50, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId: "mk", n: 1001, model });
const RT = { alt: new Map([["OWN1", [rt("OWN1", 400, 120)]], ["OWN2", [rt("OWN2", 400, 130)]], ["LOW1", [rt("LOW1", 400, 50)]]]) };
const CAP = { value: 80, unit: "kVA" };
const REQS = altReqsOf([{ item: "Đầu phát", requirement: "Công suất đầu phát liên tục 80 kVA tại 400V" }, { item: "Tần số", requirement: "50Hz" }]);
const use = (supplierId, n, genset, other = null, extra = {}) => ({ supplierId, n, genset, line: `| ${genset} | E1 |${other ? ` ${other} |` : ""}`, ...(other ? { other } : {}), power: { prime: { kVA: 80, kW: 64 } }, freq: 50, ...extra });

// Dòng chào (a [1], tổ máy G80, không ghi đầu phát) + các dòng khác của động cơ E1.
function fixture(others) {
  const u = use("a", 1, "G80");
  const built = { engines: [{ key: "E1", model: "E1", uses: [u, ...others] }], alternators: [{ key: "OWN1", model: "OWN1", make: "Stamford" }, { key: "OWN2", model: "OWN2", make: "Stamford" }, { key: "LOW1", model: "LOW1", make: "M" }] };
  const rows = new Map([u, ...others].map((x) => [`${x.supplierId}|${x.n}`, x]));
  const rowOf = (src) => rows.get(`${src?.supplierId}|${src?.n}`) || null;
  const config = (rank = 1) => ({ rank, engine: { model: "E1", src: { kind: "catalog", supplierId: "a", n: 1, line: u.line } }, alternator: null, controller: { model: "DSE7320 MKII" },
    checks: [{ item: "Công suất đầu phát", part: "alternator", status: "unclear", note: "agent: dòng không ghi đầu phát" }, { item: "Công suất", part: "genset", status: "met" }] });
  return { u, built, rowOf, config };
}
const fix = (result, f, fill = { reject: new Map(), tried: [] }, problems = []) => withFlag(true, () => makerAltFix(result, { RT, built: f.built, rowOf: f.rowOf, cap: CAP, problems, rowFill: fill }));

test("PR 3c: đúng một đầu phát ở dòng khác của chính NCC, cùng tổ máy → điền + nhãn + nguồn; check đầu phát của agent cất, chạy lại y nguyên", () => {
  const f = fixture([use("a", 1068, "G80", "OWN1"), use("b", 7, "G80", "OWN2")]);
  const result = { requirements: REQS, configs: [f.config()] };
  fix(result, f);
  const c = result.configs[0];
  assert.equal(c.alternator.model, "OWN1"); assert.equal(c.alternator.make, "Stamford");
  assert.deepEqual(c.alternator.src, { kind: "catalog", supplierId: "a", n: 1068, line: "| G80 | E1 | OWN1 |" });
  assert.equal(c.alternator.rowFill.supplierId, "a"); assert.equal(c.alternator.rowFill.n, 1068); assert.equal(c.alternator.rowFill.genset, "G80");
  assert.match(c.alternator.label, /^Đầu phát theo bảng a \[1068\] \(tổ máy G80\), NCC chưa ghi trên dòng chào$/);
  assert.ok(c.gaps.some((g) => /^Đầu phát OWN1 theo bảng a \[1068\] cho tổ máy G80; .*NCC chưa ghi: cần NCC xác nhận/.test(g)));
  assert.deepEqual(c.checks.map((x) => x.item), ["Công suất"]);
  assert.equal(c.alternator.rowFill.was.length, 1);
  assert.equal(wholeSupplier(c), false);
  // Chạy lại: gỡ rồi điền lại, y nguyên.
  const once = JSON.stringify(result.configs);
  fix(result, f);
  assert.equal(JSON.stringify(result.configs), once);
  // Gỡ: đầu phát trống, check của agent trở lại, không còn gap.
  rowFillRestore(c);
  assert.equal(c.alternator, null);
  assert.deepEqual(c.checks.map((x) => x.item).sort(), ["Công suất", "Công suất đầu phát"]);
  assert.ok(!c.gaps.some((g) => /NCC chưa ghi/.test(g)));
});

test("PR 3c: agent ghi đầu phát model rỗng (dòng không ghi) cũng được điền; gỡ thì trả lại đúng như agent ghi", () => {
  const f = fixture([use("a", 2, "G80", "OWN1")]);
  const c0 = f.config(), empty = { model: "", make: "", src: c0.engine.src };
  c0.alternator = structuredClone(empty);
  const result = { requirements: REQS, configs: [c0] };
  fix(result, f);
  assert.equal(result.configs[0].alternator.model, "OWN1");
  rowFillRestore(result.configs[0]);
  assert.deepEqual(result.configs[0].alternator, empty);
});

test("PR 3c: để trống khi không biết chính xác (nhiều ứng viên, NCC khác, tổ máy khác, tần số / công suất khác, dưới mức, trùng cấu hình, bị loại)", () => {
  const cases = [
    [[use("a", 2, "G80", "OWN1"), use("a", 3, "G80", "OWN2")], /nhiều ứng viên đầu phát cho tổ máy G80: OWN1 \[2\], OWN2 \[3\]/],
    [[use("b", 2, "G80", "OWN1")], /không dòng nào khác của a ghi đầu phát cho tổ máy G80$/],
    [[use("a", 2, "G100", "OWN1")], /không dòng nào khác của a ghi đầu phát/],
    [[use("a", 2, "G80", "OWN1", { freq: 60 })], /bỏ: \[2\] 60 Hz/],
    [[use("a", 2, "G80", "OWN1", { power: { prime: { kVA: 100 } } })], /bỏ: \[2\] prime 100 kVA ≠ 80 kVA/],
    [[use("a", 2, "G80", "LOW1")], /đầu phát LOW1 \[2\]: tờ hãng chứng minh dưới mức \(50 < 80 kVA\)/],
  ];
  for (const [others, re] of cases) {
    const f = fixture(others), result = { requirements: REQS, configs: [f.config()] }, problems = [];
    fix(result, f, undefined, problems);
    assert.equal(result.configs[0].alternator, null, String(re));
    assert.ok(problems.some((p) => /^#1 E1: đầu phát để trống \(dòng không ghi\): /.test(p) && re.test(p)), `${re}: ${problems.join(" / ")}`);
    assert.equal(result.configs[0].checks.length, 2);
  }
  // Trùng cấu hình khác (cùng động cơ + đầu phát).
  const f = fixture([use("a", 2, "G80", "OWN1")]);
  const other = { rank: 2, engine: { model: "E1" }, alternator: { model: "OWN1" }, checks: [] };
  const result = { requirements: REQS, configs: [f.config(), other] }, problems = [];
  fix(result, f, undefined, problems);
  assert.equal(result.configs[0].alternator, null);
  assert.ok(problems.some((p) => /trùng cấu hình #2/.test(p)));
  // Bị loại ở lượt đầu (còn yêu cầu đầu phát chưa đạt): để trống, lý do giữ.
  const g = fixture([use("a", 2, "G80", "OWN1")]), r2 = { requirements: REQS, configs: [g.config()] }, p2 = [];
  fix(r2, g);
  const key = r2.configs[0].alternator.rowFill.key;
  fix(r2, g, { reject: new Map([[key, "chưa đạt 1 yêu cầu đầu phát: Cấp cách điện (chưa rõ)"]]), tried: [] }, p2);
  assert.equal(r2.configs[0].alternator, null);
  assert.ok(p2.some((p) => /chưa đạt 1 yêu cầu đầu phát: Cấp cách điện \(chưa rõ\)/.test(p)), p2.join(" / "));
});

test("PR 3c: không điền khi cờ tắt, khi không truyền rowFill, khi dòng chào không ghi tên tổ máy, khi agent / dòng đã ghi đầu phát", () => {
  const f = fixture([use("a", 2, "G80", "OWN1")]);
  const off = { requirements: REQS, configs: [f.config()] };
  withFlag(false, () => makerAltFix(off, { RT, built: f.built, rowOf: f.rowOf, cap: CAP, problems: [], rowFill: { reject: new Map(), tried: [] } }));
  assert.ok(!off.configs[0].alternator?.rowFill);
  const none = { requirements: REQS, configs: [f.config()] };
  withFlag(true, () => makerAltFix(none, { RT, built: f.built, rowOf: f.rowOf, cap: CAP, problems: [] }));
  assert.equal(none.configs[0].alternator, null);
  const g = fixture([use("a", 2, "G80", "OWN1")]);
  g.u.genset = null;
  assert.match(rowFillOf(g.config(), g.u, { built: g.built, need: { hz: 50 } }).why, /không ghi tên tổ máy/);
  // Dòng chào ghi đầu phát: không đổi (PR 3 giữ đầu phát dòng ghi).
  const h = fixture([use("a", 2, "G80", "OWN2")]);
  h.u.other = "OWN1";
  const r = { requirements: REQS, configs: [h.config()] };
  fix(r, h);
  assert.equal(r.configs[0].alternator, null); // dòng ghi nhưng agent để trống: PR 3 không tự thêm, 3c chỉ xét dòng không ghi
});

test("PR 3c: rowFillOpen — mọi yêu cầu đầu phát mức core phải có check đạt (không unverified)", () => {
  const reqs = [{ item: "Công suất đầu phát", part: "alternator", level: "core" }, { item: "Cấp cách điện", part: "alternator", level: "core" }, { item: "IP", part: "alternator", level: "option" }, { item: "Công suất", part: "genset", level: "core" }];
  const c = { checks: [{ item: "Công suất đầu phát", status: "met" }, { item: "Cấp cách điện", status: "unclear" }] };
  assert.deepEqual(rowFillOpen(c, reqs), ["Cấp cách điện (chưa rõ)"]);
  c.checks[1].status = "met"; assert.deepEqual(rowFillOpen(c, reqs), []);
  c.checks[0].unverified = true; assert.deepEqual(rowFillOpen(c, reqs), ["Công suất đầu phát (chưa khớp nguồn)"]);
  assert.deepEqual(rowFillOpen({ checks: [] }, reqs.slice(0, 1)), ["Công suất đầu phát (chưa chấm)"]);
});
