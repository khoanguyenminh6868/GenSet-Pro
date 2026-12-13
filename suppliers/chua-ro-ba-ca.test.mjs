// Ba ca "chưa rõ" để cấu hình được giữ (chua-ro-ba-ca, Khoa 13/12/2026, sau #1634 bỏ cấu hình không đạt):
// (1) BĐK có tên / hãng mà hệ thống chưa có tờ / nguồn → chưa rõ (noController); không có gì về BĐK → vẫn không đạt.
// (2) Bộ điều tốc mà các nguồn của động cơ ghi khác nhau (cơ ↔ điện tử) → chưa rõ (govChecks); mọi nguồn trái HSMT → vẫn không đạt.
// (3) HSMT nêu đích danh model đầu phát, cấu hình dùng model khác → chưa rõ + "NCC phải chứng minh tương đương" (altModelChecks);
//     thông số / hãng đầu phát vẫn như cũ.
import test from "node:test";
import assert from "node:assert/strict";
import { rankConfigs, NO_CONTROLLER, govChecks, govWant, govKind, altModelChecks, ALT_EQUIV_NOTE, makerSheetChecks } from "./config-bot.mjs";

const ctlReq = { item: "Chức năng bảo vệ", part: "controller", level: "core", requirement: "Bảo vệ quá tốc" };
const cfg = (name, extra = {}) => ({ engine: { model: name, make: "Cummins" }, alternator: { model: "UCI274" }, suppliers: [{ supplierId: "x", n: 1 }], checks: [], ...extra });
const noCtl = (c) => c.checks.find((x) => x.item === NO_CONTROLLER);
const shape = (r) => JSON.stringify({ c: r.configs.map((c) => [c.engine.model, c.checks.map((x) => [x.item, x.status, x.offered, x.note])]), d: (r.dropped || []).map((d) => d.name), n: r.notes, m: r.message });

test("ca 1: BĐK có tên mà chưa nguồn (Deutz SQHD275 DSE8610) → chưa rõ, giữ", () => {
  const r = { requirements: [ctlReq], configs: [cfg("BF6M1015C-LA G1", { controller: { model: "DSE8610", make: "Deep Sea", unverified: true } })] };
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
  const x = noCtl(r.configs[0]);
  assert.equal(x.status, "unclear");
  assert.match(x.offered, /DSE8610 \(Deep Sea\)/);
  assert.match(x.note, /chưa có tờ \/ nguồn chứng minh nên chưa rõ/);
  assert.equal(r.dropped, undefined);
});

test("ca 1: chỉ có hãng BĐK (Mitsubishi MB-M900 \"Deep Sea\") → chưa rõ, giữ", () => {
  const r = { requirements: [ctlReq], configs: [cfg("S12R-PTA", { controller: { model: null, make: "Deep Sea" } })] };
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
  assert.equal(noCtl(r.configs[0]).status, "unclear");
  assert.match(noCtl(r.configs[0]).offered, /hãng Deep Sea/);
});

test("ca 1 vẫn không đạt: cấu hình không có gì về BĐK mà HSMT đòi BĐK → bỏ", () => {
  const r = { requirements: [ctlReq], configs: [cfg("QSZ13-G3"), cfg("6BTAA5.9-G12", { controller: { model: "DSE6120 MKIII", make: "Deep Sea" } })] };
  rankConfigs(r);
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["6BTAA5.9-G12"]);
  assert.equal(r.dropped.length, 1);
  assert.equal(r.dropped[0].fails[0].item, NO_CONTROLLER);
  assert.ok(!noCtl(r.configs[0]), "BĐK có nguồn: không có check của code");
  // HSMT không đòi BĐK (chỉ option): không check, không bỏ.
  const o = { requirements: [{ ...ctlReq, level: "option" }], configs: [cfg("QSZ13-G3")] };
  rankConfigs(o);
  assert.equal(o.configs.length, 1);
  assert.ok(!noCtl(o.configs[0]));
});

test("ca 1: lũy đẳng; check cũ not_met của bản lưu đổi theo BĐK hiện có; BĐK có nguồn thì gỡ check", () => {
  const stored = { item: NO_CONTROLLER, status: "not_met", byCode: true, offered: "Không có bộ điều khiển nào có nguồn trong cấu hình này", part: "controller", level: "core" };
  const r = { requirements: [ctlReq], configs: [cfg("S12R-PTA", { controller: { make: "Deep Sea" }, checks: [stored] })] };
  rankConfigs(r);
  const once = shape(r);
  rankConfigs(r);
  assert.equal(shape(r), once);
  assert.equal(r.configs[0].checks.filter((x) => x.item === NO_CONTROLLER).length, 1);
  assert.equal(noCtl(r.configs[0]).status, "unclear");
  r.configs[0].controller = { model: "DSE8610", make: "Deep Sea" };
  rankConfigs(r);
  assert.ok(!noCtl(r.configs[0]));
});

const govReq = { item: "Bộ điều tốc", code: "governor", part: "engine", level: "core", requirement: "Điều tốc điện tử, chế độ isochronous hoặc tương đương", quote: "Điều tốc điện tử (Electronic Governor) tích" };
const gov = (supplierId, n, value) => ({ key: "gov", value, supplierId, n, line: `| WP13D385E200 | ${value} |` });
const govCheck = (extra = {}) => ({ item: "Bộ điều tốc", part: "engine", level: "core", status: "not_met", offered: "Governor: Mechanical (điều tốc cơ khí)", sourceQuote: "| 6L | Mechanical |", ...extra });

test("ca 2: nguồn ghi cơ khí và điện tử (WP13D385E200) → chưa rõ, nêu từng nguồn; giữ", () => {
  const facts = [gov("jet-power", 135, "Mechanical"), gov("haitai", 101, "Mechanical"), gov("landtop-fuzhou", 104, "Electronic"), gov("depco-power", 2081, "Electrical")];
  const c = cfg("WP13D385E200", { controller: { model: "DSE7320" }, checks: [govCheck()] });
  govChecks(c, [govReq], facts);
  const x = c.checks[0];
  assert.equal(x.status, "unclear");
  assert.equal(x.conflict, true);
  assert.match(x.note, /HSMT yêu cầu điều tốc điện tử; các nguồn của động cơ WP13D385E200 ghi khác nhau \(cơ khí ↔ điện tử\)/);
  assert.match(x.note, /Mechanical \(jet-power \[135\]\).*Electronic \(landtop-fuzhou \[104\]\)/);
  assert.deepEqual(x.govConflict.map((g) => g.kind), ["m", "m", "e", "e"]);
  const note = x.note;
  govChecks(c, [govReq], facts);
  assert.equal(c.checks[0].note, note, "lũy đẳng");
  const r = { requirements: [govReq], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
});

test("ca 2 vẫn không đạt: mọi nguồn cùng cơ khí, HSMT đòi điện tử (Kubota V3300) → bỏ", () => {
  const facts = [gov("a", 1, "Mechanical"), gov("b", 2, "机械"), gov("c", 3, "Cơ khí?"), { key: "cyl", value: "4", supplierId: "a", n: 1, line: "" }];
  const c = cfg("V3300", { controller: { model: "DSE7320" }, checks: [govCheck({ offered: "Cơ khí" })] });
  govChecks(c, [govReq], facts);
  assert.equal(c.checks[0].status, "not_met");
  const r = { requirements: [govReq], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.equal(r.dropped[0].fails[0].item, "Bộ điều tốc");
});

test("ca 2: không đụng check theo tờ hãng, check met / chưa rõ, yêu cầu không rõ loại; đọc mã từ tên mục", () => {
  const facts = [gov("a", 1, "Mechanical"), gov("b", 2, "Electronic")];
  const sheet = cfg("X", { checks: [govCheck({ byCode: true, rule: "to-hang" })] });
  govChecks(sheet, [govReq], facts);
  assert.equal(sheet.checks[0].status, "not_met");
  const metC = cfg("X", { checks: [govCheck({ status: "met" })] });
  govChecks(metC, [govReq], facts);
  assert.equal(metC.checks[0].status, "met");
  const any = cfg("X", { checks: [govCheck()] });
  govChecks(any, [{ ...govReq, requirement: "Điều tốc cơ khí hoặc điện tử", quote: "" }], facts);
  assert.equal(any.checks[0].status, "not_met", "HSMT nhận cả hai loại: không xét");
  // Bản lưu cũ không có `code` (IB2600574589 "Hệ thống điều tốc"): codeOf đọc từ tên mục.
  const old = cfg("X", { checks: [govCheck({ item: "Hệ thống điều tốc" })] });
  govChecks(old, [{ ...govReq, code: undefined, item: "Hệ thống điều tốc" }], facts);
  assert.equal(old.checks[0].status, "unclear");
  assert.equal(govWant("Điện tử"), "e");
  assert.equal(govKind("电子式"), "e");
  assert.equal(govKind("Mechanical / Electronic"), null);
});

test("ca 2: makerSheetChecks đọc bộ điều tốc như trước (govWant / govKind dùng chung)", () => {
  const facts = { engine: [{ key: "gov", value: "Electronic", supplierId: "maker", n: 1, line: "| Governor | Electronic |", sheet: true }, { key: "gov", value: "Mechanical", supplierId: "asm", n: 2, line: "| Mechanical |" }] };
  const c = cfg("X", { checks: [{ item: "Bộ điều tốc", part: "engine", level: "core", status: "unclear" }] });
  makerSheetChecks(c, [govReq], facts);
  assert.equal(c.checks[0].status, "met");
  assert.equal(c.checks[0].rule, "to-hang");
});

const altReq = { item: "Model đầu phát", code: "alt_model", part: "alternator", level: "core", requirement: "TAL-A44-J", quote: "Model:TAL-A44-J" };
const altCheck = (extra = {}) => ({ item: "Model đầu phát", part: "alternator", level: "core", status: "not_met", offered: "UC274F", note: "Khác model TAL-A44-J HSMT nêu", ...extra });

test("ca 3: HSMT nêu model đầu phát (TAL-A44-J), cấu hình dùng UC274F, HSMT không ghi tương đương → chưa rõ + NCC chứng minh; giữ", () => {
  const c = cfg("6BTAA5.9-G12", { alternator: { model: "UC274F" }, controller: { model: "DSE6120 MKIII" }, checks: [altCheck()] });
  altModelChecks(c, [altReq]);
  assert.equal(c.checks[0].status, "unclear");
  assert.ok(c.checks[0].note.includes(ALT_EQUIV_NOTE));
  assert.match(c.checks[0].note, /HSMT nêu model đầu phát "TAL-A44-J", cấu hình dùng đầu phát UC274F/);
  const note = c.checks[0].note;
  altModelChecks(c, [altReq]);
  assert.equal(c.checks[0].note, note, "lũy đẳng");
  const r = { requirements: [altReq], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
});

test("ca 3 vẫn không đạt: thông số đầu phát, hãng đầu phát HSMT đòi; đúng model / không có đầu phát thì không đổi", () => {
  const pow = { item: "Công suất đầu phát", code: "alt_power", part: "alternator", level: "core", requirement: "≥ 40 kVA" };
  const mk = { item: "Hãng đầu phát", code: "alt_make", part: "alternator", level: "core", requirement: "Leroy Somer" };
  const c = cfg("4BT3.9-G2", { alternator: { model: "PI144H" }, controller: { model: "DSE7320" }, checks: [
    { item: "Công suất đầu phát", part: "alternator", level: "core", status: "not_met", offered: "35 kVA" },
    { item: "Hãng đầu phát", part: "alternator", level: "core", status: "not_met", offered: "Stamford" },
    altCheck({ offered: "PI144H" }),
  ] });
  altModelChecks(c, [pow, mk, altReq]);
  assert.deepEqual(c.checks.map((x) => x.status), ["not_met", "not_met", "unclear"]);
  const r = { requirements: [pow, mk, altReq], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.deepEqual(r.dropped[0].fails.map((f) => f.item), ["Công suất đầu phát", "Hãng đầu phát"]);
  // Đúng model HSMT nêu (cách viết khác) mà agent ghi not_met: không đổi; cấu hình không có đầu phát: không đổi.
  const same = cfg("X", { alternator: { model: "TAL A44 J" }, checks: [altCheck({ offered: "TAL A44 J" })] });
  altModelChecks(same, [altReq]);
  assert.equal(same.checks[0].status, "not_met");
  const none = cfg("X", { alternator: {}, checks: [altCheck({ offered: "" })] });
  altModelChecks(none, [altReq]);
  assert.equal(none.checks[0].status, "not_met");
});
