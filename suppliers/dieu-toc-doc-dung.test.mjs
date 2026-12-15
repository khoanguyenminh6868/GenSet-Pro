// node --test suppliers/dieu-toc-doc-dung.test.mjs — đọc điều tốc đúng (dieu-toc-doc-dung, Khoa duyệt 14/12/2026; điều tra
// nghiem-thu/dieu-toc-hai-loai.md nhánh dieu-phoi). Mỗi luật một ca dương và ca âm, ở CẢ bước chọn (spec-wants scoreRow) lẫn bước chấm
// (config-bot govChecks):
//   (1) ô điều tốc trống + hệ nhiên liệu của đúng mã là common rail / EUI / EUP → điện tử (căn cứ ở dữ liệu kiểm, không chữ "suy ra");
//       có ô cơ khí → chưa rõ; bơm cơ không suy ra cơ khí.
//   (2) NCC ghi cả hai kiểu → "cần xác nhận", 0 điểm, không mâu thuẫn, không bị loại.
//   (3) ngoại lệ tường minh: bỏ ô của depco-power n2255 / 2256 / 2257, powerpack n202 / 207; younes-bros n1038 / 1039 / 1041 đọc là điện tử.
//   (4) một hàm govKind / govWant cho hai bước: GAC, 电控, ECU là điện tử.
import test from "node:test";
import assert from "node:assert/strict";
import * as SW from "./spec-wants.mjs";
import { govChecks, govKind, govWant, makerSheetChecks, rankConfigs, GOV_BOTH_MARK } from "./config-bot.mjs";

const govReq = (w = "e") => ({ item: "Bộ điều tốc", code: "governor", part: "engine", level: "core", requirement: w === "e" ? "Điều tốc điện tử" : "Điều tốc cơ khí", quote: "" });
const gov = (supplierId, n, value) => ({ key: "gov", value, supplierId, n, line: `| Governor | ${value} |` });
const fuel = (supplierId, n, value) => ({ key: "fuelsys", value, supplierId, n, line: `| Fuel system | ${value} |` });
const cfg = (model, checks = []) => ({ engine: { model, make: "X" }, alternator: { model: "UCI274" }, controller: { model: "DSE7320" }, suppliers: [{ supplierId: "x", n: 1 }], checks });
const chk = (status) => ({ item: "Bộ điều tốc", part: "engine", level: "core", status, offered: "?" });
const pick = (facts, w = "e") => SW.scoreRow({ governor: w }, facts, null);
const judge = (facts, status, w = "e", model = "M") => { const c = cfg(model, status ? [chk(status)] : []); govChecks(c, [govReq(w)], facts); return c.checks[0]; };

test("(4) một hàm cho hai bước: GAC, 电控, ECU là điện tử; ghi cả hai kiểu không là một kiểu", () => {
  assert.equal(govKind, SW.govKind);
  assert.equal(govWant, SW.govWant);
  assert.equal(SW.govWantOf, SW.govKind);
  for (const v of ["Electrical (GAC governor)", "GAC", "电控", "ECU", "điều tốc ECU / EMS", "Electronic", "电子式", "电喷", "Điện tử"]) assert.equal(govKind(v), "e", v);
  for (const v of ["Mechanical", "机械式", "Cơ khí"]) assert.equal(govKind(v), "m", v);
  // Ca âm: hai chữ, không chữ nào, chữ trông giống.
  for (const v of ["Mechanical / Electronic", "机械/电子式", "Woodward", "", "ECUADOR", "GACX", "Điều tốc cơ khí hoặc điện tử"]) assert.equal(govKind(v), null, v);
  assert.equal(SW.govBoth("Mechanical/ Electrical"), true);
  assert.equal(SW.govBoth("Electronic"), false);
  // config-bot từng không nhận ECU ở chữ HSMT: nay bước chấm hiểu "điều tốc ECU" là điện tử như bước chọn.
  assert.deepEqual(SW.wantsOf("Động cơ: Bộ điều tốc | ECU"), { governor: "e" });
  const c = cfg("M", [chk("not_met")]);
  govChecks(c, [{ ...govReq(), requirement: "Bộ điều tốc ECU" }], [gov("a", 1, "Mechanical"), gov("b", 2, "GAC governor")]);
  assert.equal(c.checks[0].status, "unclear", "GAC của nguồn là điện tử ở bước chấm → hai kiểu → chưa rõ");
});

test("(1) ô điều tốc trống + common rail của đúng mã → điện tử ở bước chọn", () => {
  const f = [fuel("hd-hyundai-infracore", 1011, "Common rail, Direct injection controlled by ECU")];
  const e = pick(f, "e"), m = pick(f, "m");
  assert.equal(e.marks.governor, "met");
  assert.equal(e.score, SW.POINTS.governor);
  assert.ok(!e.why.join(" ").match(/suy/i), "không in chữ suy ra");
  assert.deepEqual(e.basis.governor.fuel.map((x) => [x.supplierId, x.n]), [["hd-hyundai-infracore", 1011]], "căn cứ giữ để truy lại");
  assert.equal(m.marks.governor, "not_met");
  assert.equal(m.score, SW.FAIL);
  for (const v of ["高压共轨", "Cummins direct injection MCRS", "EUI", "Electric Unit Pump System", "Liebherr Common Rail with ECU", "XPI", "HPCR"]) assert.equal(SW.govStateOf([fuel("a", 1, v)]).state, "e", v);
  // Ô điều tốc chỉ là chữ hệ nhiên liệu ("Common rail" dưới nhãn điều tốc) thì vẫn là ô trống.
  assert.equal(SW.govStateOf([gov("a", 1, "Common rail")]).state, "e");
});

test("(1) ca âm: có ô cơ khí → chưa rõ; bơm cơ / phun điện tử chung / HPI / PT / ô chữ khác → không suy ra; bơm cơ không suy ra cơ khí", () => {
  const conflict = [gov("longkai-power", 1141, "mechanical"), fuel("genlitec", 1248, "Common-rail")];
  assert.equal(SW.govStateOf(conflict).state, "conflict");
  const p = pick(conflict, "e");
  assert.equal(p.marks.governor, "unclear");
  assert.equal(p.score, 0);
  assert.ok(p.why.some((w) => /nguồn ghi khác nhau/.test(w)));
  assert.equal(pick(conflict, "m").score, 0, "HSMT đòi cơ khí: cũng chưa rõ, không cộng");
  for (const v of ["Mechanical pump", "Electronic Fuel Injection", "Direct injection Cummins HPI", "Direct Injection Cummins PT", "UNIT INJECTOR HYBRID", "Direct injection", "pump-line-nozzle (2x in-line pump)"])
    assert.equal(SW.govStateOf([fuel("a", 1, v)]).state, "none", v);
  // Bơm cơ không suy ra điều tốc cơ: ô điện tử + bơm cơ vẫn là điện tử; chỉ bơm cơ vẫn là không rõ.
  assert.equal(SW.govStateOf([gov("a", 1, "Electronic"), fuel("a", 1, "Mechanical Pump")]).state, "e");
  assert.equal(pick([fuel("a", 1, "Mechanical Pump")], "m").marks.governor, "none");
  // Nguồn hệ nhiên liệu trái nhau (common rail ↔ bơm cơ), hay ô điều tốc ghi chữ không rõ kiểu ("Woodward"): không suy ra.
  assert.equal(SW.govStateOf([fuel("a", 1, "common rail"), fuel("b", 2, "Mechanical pump")]).state, "none");
  assert.equal(SW.govStateOf([gov("a", 1, "Woodward"), fuel("b", 2, "common rail")]).state, "none");
  // Fact của mã khác không vào: govStateOf chỉ nhận fact của đúng mã (modelFacts theo khoá), không có fact thì không có gì.
  assert.equal(SW.govStateOf([]).state, "none");
});

test("(1) bước chấm: check chưa rõ / chưa có → đạt / không đạt theo HSMT, căn cứ ở govFuel; check đạt / không đạt của agent giữ nguyên", () => {
  const f = [fuel("quanchai", 102, "common rail")];
  const x = judge(f, "unclear", "e", "4B552C31");
  assert.equal(x.status, "met");
  assert.equal(x.rule, "gov-fuel");
  assert.equal(x.byCode, true);
  assert.deepEqual(x.govFuel, [{ supplierId: "quanchai", n: 102, line: "| Fuel system | common rail |", value: "common rail" }]);
  assert.ok(!/suy/i.test(x.note), x.note);
  assert.equal(judge(f, null, "e").status, "met", "chưa có check: code ghi");
  assert.equal(judge(f, "unclear", "m").status, "not_met");
  // Ca âm: agent đã chấm thì không đụng; có ô cơ khí → không đạt của agent thành chưa rõ (mâu thuẫn), đạt giữ.
  assert.equal(judge(f, "not_met", "e").status, "not_met");
  assert.equal(judge(f, "met", "m").status, "met");
  const cf = [gov("longkai-power", 1141, "mechanical"), fuel("genlitec", 1248, "Common-rail")];
  const y = judge(cf, "not_met", "e");
  assert.equal(y.status, "unclear");
  assert.equal(y.conflict, true);
  assert.match(y.note, /hệ nhiên liệu Common-rail \(genlitec \[1248\]\)/);
  assert.equal(judge(cf, "unclear", "e").status, "unclear", "không thành đạt");
  assert.equal(judge([fuel("a", 1, "Mechanical pump")], "unclear", "m").status, "unclear", "bơm cơ không suy ra cơ khí");
});

test("(2) NCC ghi cả hai kiểu (một ô, hay hai dòng cùng NCC) → cần xác nhận, 0 điểm, không mâu thuẫn, không bị loại", () => {
  const one = [gov("fdk-energy", 1100, "Electric/Mechanical"), gov("genlitec", 1076, "Electronic"), gov("kaihua-genset", 1065, "Electronic")];
  const two = [gov("acepow-fuan", 104, "Electronic"), gov("acepow-fuan", 104, "Mechanically"), gov("depco-power", 2549, "Electrical")];
  for (const f of [one, two]) {
    assert.equal(SW.govStateOf(f).state, "both");
    for (const w of ["e", "m"]) {
      const p = pick(f, w);
      assert.equal(p.score, 0);
      assert.equal(p.marks.governor, "unclear");
      assert.ok(p.why.includes("cần xác nhận: điều tốc (NCC ghi cả hai kiểu)"), p.why.join(" | "));
    }
    for (const st of ["not_met", "met", "unclear", null]) {
      const x = judge(f, st, "e", "1104D-44TG2");
      assert.equal(x.status, "confirm", String(st));
      assert.equal(x.confirm, "order");
      assert.ok(!x.conflict && !x.govConflict, "không phải mâu thuẫn");
      assert.ok(x.note.includes(GOV_BOTH_MARK));
    }
  }
  const x = judge(one, "not_met");
  assert.deepEqual(x.govBoth, ["fdk-energy"]);
  assert.match(x.note, /nhà cung cấp fdk-energy ghi động cơ M có cả hai kiểu điều tốc \(cơ khí và điện tử\): Electric\/Mechanical \(fdk-energy \[1100\]\)/);
  // Lũy đẳng + không bị loại khi xếp.
  const c = cfg("1104D-44TG2", [chk("not_met")]);
  govChecks(c, [govReq()], one);
  const note = c.checks[0].note;
  govChecks(c, [govReq()], one);
  assert.equal(c.checks[0].note, note);
  const r = { requirements: [govReq()], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 1);
  assert.equal(r.configs[0].checks.find((y) => y.item === "Bộ điều tốc").status, "confirm");
});

test("C3 (Khoa 15/12/2026): dòng chào tự ghi rõ một loại → loại của chính dòng; chỉ NCC ghi một loại ở mọi trang (acepow-fuan n104 hai dòng được áp)", () => {
  const K = "4BT3.9-G2", lE = "| APW-60 | 4BT3.9-G2 | Electronic", lM = "| APW-60 | 4BT3.9-G2 | Mechanically";
  const f = [gov("longkai-power", 1052, "Mechanical/Electrical"), gov("sanq-power", 1011, "Electronic"), gov("sanq-power", 1012, "Electronic"),
    gov("voltgent", 1530, "Electronic"), gov("voltgent", 1529, "Mechanical"), gov("gfe-power", 7, "Mechanical"),
    { ...gov("acepow-fuan", 104, "Electronic"), line: lE }, { ...gov("acepow-fuan", 104, "Mechanically"), line: lM }];
  const sc = (want, own) => SW.scoreRow({ governor: want }, f, null, { model: K, own: [own] });
  assert.equal(SW.govStateOf(f, { model: K }).state, "both", "không dòng: vẫn cả hai");
  // Áp: NCC một loại ở mọi trang (sanq-power hai trang cùng điện tử; gfe-power cơ khí), acepow-fuan mỗi dòng một loại cùng trang.
  assert.deepEqual([sc("e", { supplierId: "sanq-power", n: [1011] }).score, sc("m", { supplierId: "sanq-power", n: [1011] }).score], [SW.POINTS.governor, SW.FAIL]);
  assert.deepEqual([sc("m", { supplierId: "gfe-power", n: [7] }).score, sc("e", { supplierId: "gfe-power", n: [7] }).score], [SW.POINTS.governor, SW.FAIL]);
  assert.deepEqual([sc("e", { supplierId: "acepow-fuan", n: [104], line: lE }).score, sc("e", { supplierId: "acepow-fuan", n: [104], line: lM }).score], [SW.POINTS.governor, SW.FAIL]);
  const r = sc("e", { supplierId: "sanq-power", n: [1011] });
  assert.ok(r.why.some((w) => /dòng chào sanq-power \[1011\]/.test(w)), r.why.join(" | "));
  assert.deepEqual(r.basis.governor.row.map((x) => x.n), [1011]);
  // Không áp: NCC mỗi trang một loại (voltgent), ô hai chữ (longkai), dòng không ô, acepow không có chữ dòng (hai ô cùng số nguồn).
  for (const own of [{ supplierId: "voltgent", n: [1530] }, { supplierId: "longkai-power", n: [1052] }, { supplierId: "sanq-power", n: [999] }, { supplierId: "acepow-fuan", n: [104] }]) {
    const x = sc("e", own);
    assert.equal(x.score, 0, JSON.stringify(own));
    assert.ok(x.why.includes("cần xác nhận: điều tốc (NCC ghi cả hai kiểu)"));
  }
  // NCC có cả ô hai chữ lẫn ô một loại ở trang khác: không áp.
  const g = [...f, gov("longkai-power", 1060, "Electronic")];
  assert.equal(SW.scoreRow({ governor: "e" }, g, null, { model: K, own: [{ supplierId: "longkai-power", n: [1060] }] }).score, 0);
  // Tờ hãng thắng dòng chào: mã có tờ hãng (G2) → theo tờ dù dòng ghi một loại.
  const t = [{ ...gov("weichai-power", 113, "Electronic Governor"), sheet: true }, ...f];
  assert.equal(SW.scoreRow({ governor: "e" }, t, null, { model: "WP10D200E200", own: [{ supplierId: "gfe-power", n: [7] }] }).score, 0, "dòng ghi ngược tờ: cần xác nhận");
  // Bước chấm: theo dòng của cấu hình, ghi đè agent; NCC mỗi trang một loại → confirm.
  const c1 = { ...cfg(K, [chk("unclear")]), suppliers: [{ supplierId: "sanq-power", n: 1011 }] };
  govChecks(c1, [govReq()], f);
  assert.equal(c1.checks[0].status, "met");
  assert.equal(c1.checks[0].rule, "gov-dong-chao");
  assert.deepEqual([...c1.checks[0].govRow.both].sort(), ["acepow-fuan", "longkai-power", "voltgent"]);
  const c2 = { ...cfg(K, [chk("met")]), suppliers: [{ supplierId: "gfe-power", n: 7 }] };
  govChecks(c2, [govReq()], f);
  assert.equal(c2.checks[0].status, "not_met");
  const c3 = { ...cfg(K, [chk("met")]), suppliers: [{ supplierId: "voltgent", n: 1530 }] };
  govChecks(c3, [govReq()], f);
  assert.equal(c3.checks[0].status, "confirm");
  // Hai dòng của cấu hình ghi hai loại khác nhau → không áp.
  const c4 = { ...cfg(K, [chk("met")]), suppliers: [{ supplierId: "sanq-power", n: 1011 }, { supplierId: "gfe-power", n: 7 }] };
  govChecks(c4, [govReq()], f);
  assert.equal(c4.checks[0].status, "confirm");
});

test("(2) ca âm: hai NCC khác nhau trái nhau là mâu thuẫn (chưa rõ), không phải 'cả hai'; tờ hãng / bản / nhóm không đụng", () => {
  const f = [gov("a", 1, "Mechanical"), gov("b", 2, "Electronic")];
  assert.equal(SW.govStateOf(f).state, "conflict");
  assert.ok(pick(f).why.includes("cần xác nhận: điều tốc (nguồn ghi khác nhau)"));
  const x = judge(f, "not_met");
  assert.equal(x.status, "unclear");
  assert.equal(x.conflict, true);
  assert.equal(judge(f, "met").status, "met", "đạt của agent giữ như trước");
  const both = [gov("fdk-energy", 1100, "Electric/Mechanical")];
  for (const extra of [{ rule: "to-hang", byCode: true }, { version: "x" }, { parts: [{ item: "a", status: "met" }] }]) {
    const c = cfg("M", [{ ...chk("not_met"), ...extra }]);
    govChecks(c, [govReq()], both);
    assert.equal(c.checks[0].status, "not_met", JSON.stringify(extra));
  }
  // HSMT nhận cả hai kiểu: không xét.
  const c = cfg("M", [chk("not_met")]);
  govChecks(c, [{ ...govReq(), requirement: "Điều tốc cơ khí hoặc điện tử" }], both);
  assert.equal(c.checks[0].status, "not_met");
});

test("(3) ngoại lệ tường minh: 5 trang tự mâu thuẫn bỏ ô; 3 ô younes-bros đọc là điện tử", () => {
  // S6B-PTA2: depco-power n2126 "Electrical" + n2256 "Mechanical" (trang mẫu tự mâu thuẫn) → điện tử.
  const s6 = [gov("depco-power", 2126, "Electrical"), { ...gov("depco-power", 2256, "Mechanical"), line: "| Governor | Mechanical | Displacement(L) | 12.88" }];
  assert.equal(SW.govStateOf(s6).state, "e");
  assert.equal(pick(s6, "e").score, SW.POINTS.governor);
  // 2506A-E15TAG2: powerpack n202 "Mechanic" bỏ, younes-bros n1041 MEUI → điện tử.
  const p25 = [gov("ade-power", 2068, "Electronic"), gov("legapower", 107, "ECU"), gov("powerpack", 202, "Mechanic"), gov("younes-bros", 1041, "Mechanically actuated electronically controlled")];
  assert.equal(SW.govStateOf(p25).state, "e");
  assert.equal(pick(p25, "m").score, SW.FAIL);
  const y = SW.govRead(p25).find((g) => g.f.supplierId === "younes-bros");
  assert.equal(y.kind, "e");
  assert.equal(y.exception.khoa, "Khoa 14/12/2026");
  assert.ok(!SW.govRead(p25).some((g) => g.f.supplierId === "powerpack"));
  const c = cfg("2506A-E15TAG2", [chk("not_met")]);
  govChecks(c, [govReq("m")], p25);
  assert.equal(c.checks[0].status, "not_met", "mọi nguồn còn lại điện tử, HSMT đòi cơ khí: không đạt (trước: chưa rõ)");
  // Tờ hãng: ô bị bỏ không còn là "nguồn ghi khác".
  const sheet = { engine: [{ ...gov("perkins", 9, "Electronic"), sheet: true }, gov("powerpack", 207, "Mechanic")] };
  const k = cfg("2806A-E18TTAG5", [chk("unclear")]);
  makerSheetChecks(k, [govReq()], sheet);
  assert.equal(k.checks[0].status, "unclear", "không còn nguồn nào ghi khác tờ hãng: không có gì để theo tờ hãng");
});

test("(6) Perkins 1103A / 1104A (G1): tiêu chuẩn cơ khí, tuỳ chọn điện tử — HSMT cơ khí đạt, điện tử cần xác nhận khi đặt hàng", () => {
  const f = [gov("sanq-power", 1049, "Electronic/mechanical"), gov("depco-power", 2437, "Mechanical"), gov("younes-bros", 1023, "Electronic")];
  for (const model of ["1103A-33G", "1103A33G", "1103A-33TG1", "1103A-33TG2", "1104A-44TG1", "1104A-44TG2"]) assert.equal(SW.govStateOf(f, { model }).state, "m-opt-e", model);
  const m = pick(f, "m"), e = SW.scoreRow({ governor: "e" }, f, null, { model: "1104A-44TG2" });
  assert.equal(SW.scoreRow({ governor: "m" }, f, null, { model: "1103A-33G" }).score, SW.POINTS.governor);
  assert.equal(m.marks.governor, "unclear", "không có mã: luật cũ (NCC ghi cả hai)");
  assert.equal(e.score, 0);
  assert.ok(e.why.includes("cần xác nhận: điều tốc (điện tử là tuỳ chọn, xác nhận khi đặt hàng)"), e.why.join(" | "));
  assert.deepEqual(e.basis.governor.sheet, [{ supplierId: "perkins", n: 1033, line: "Woodward electronic governor (LCG2)" }]);
  for (const st of ["not_met", "met", "unclear", null]) {
    const xm = judge(f, st, "m", "1103A-33TG1"), xe = judge(f, st, "e", "1103A-33TG1");
    assert.equal(xm.status, "met", String(st));
    assert.equal(xm.rule, "gov-to-hang");
    assert.deepEqual(xm.factSrc, { supplierId: "perkins", n: 1032, line: "Woodward electronic governor (LCG2)" });
    assert.equal(xe.status, "confirm");
    assert.equal(xe.confirm, "order");
    assert.ok(!xe.govBoth && !xe.conflict);
  }
  // Ca âm: mã Perkins khác (1104A-44T, 1106A-70TG1) không thuộc danh sách → luật thường.
  assert.notEqual(SW.govStateOf(f, { model: "1104A-44T" }).state, "m-opt-e");
  assert.notEqual(SW.govStateOf(f, { model: "1106A-70TG1" }).state, "m-opt-e");
  assert.notEqual(SW.govStateOf(f, { model: "1104A44TG1★" }).state, "m-opt-e", "khoá có dấu chú thích là mã riêng của danh mục: không gộp");
});

test("(5) tờ hãng đúng mã ghi một kiểu, NCC trái nhau (G2): theo tờ hãng; NCC của dòng / cấu hình ghi kiểu kia → cần xác nhận", () => {
  const wp = [{ ...gov("weichai-power", 113, "Electronic Governor"), sheet: true }, gov("acepow-fuan", 104, "Electronic"), gov("acepow-fuan", 104, "Mechanically"), gov("jet-power", 135, "Mechanical"), gov("landtop-fuzhou", 104, "Electronic")];
  const s = SW.govStateOf(wp, { model: "WP10D200E200" });
  assert.equal(s.state, "sheet");
  assert.equal(s.kind, "e");
  assert.deepEqual(s.others, ["acepow-fuan", "jet-power"]);
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { own: ["landtop-fuzhou"] }).score, SW.POINTS.governor);
  assert.equal(SW.scoreRow({ governor: "m" }, wp, null, { own: ["landtop-fuzhou"] }).score, SW.FAIL);
  const ownM = SW.scoreRow({ governor: "e" }, wp, null, { own: ["jet-power"] });
  assert.equal(ownM.score, 0);
  assert.ok(ownM.why.includes("cần xác nhận: điều tốc (NCC của dòng ghi khác tờ hãng)"), ownM.why.join(" | "));
  // Bước chấm: NCC của cấu hình là nguồn của "x"; landtop ghi đúng tờ → theo tờ; jet-power ghi kiểu kia → cần xác nhận.
  const c1 = { ...cfg("WP10D200E200", [chk("not_met")]), suppliers: [{ supplierId: "landtop-fuzhou", n: 104 }] };
  govChecks(c1, [govReq()], wp);
  assert.equal(c1.checks[0].status, "met");
  assert.equal(c1.checks[0].rule, "gov-to-hang");
  assert.match(c1.checks[0].note, /theo tờ thông số hãng \(weichai-power \[113\]: điều tốc điện tử\); trang nhà lắp ráp acepow-fuan, jet-power ghi khác\./);
  const c2 = { ...cfg("WP10D200E200", [chk("met")]), suppliers: [{ supplierId: "jet-power", n: 135 }] };
  govChecks(c2, [govReq()], wp);
  assert.equal(c2.checks[0].status, "confirm");
  assert.deepEqual(c2.checks[0].govSheet.ownOther, ["jet-power"]);
  const c3 = { ...cfg("WP10D200E200", [chk("unclear")]), suppliers: [{ supplierId: "landtop-fuzhou", n: 104 }] };
  govChecks(c3, [govReq("m")], wp);
  assert.equal(c3.checks[0].status, "not_met", "tờ hãng điện tử, HSMT cơ khí");
  // Câu tờ Perkins tường minh: 403D-11G / 404D-22G cơ khí, 404D-22TG điện tử.
  const p = [gov("sanq-power", 1007, "Electronic"), gov("depco-power", 2439, "Mechanical")];
  assert.deepEqual([SW.govStateOf(p, { model: "404D-22G" }).kind, SW.govStateOf(p, { model: "403D-11G" }).kind, SW.govStateOf(p, { model: "404D-22TG" }).kind], ["m", "m", "e"]);
  assert.equal(SW.govStateOf(p, { model: "404D-22G" }).sheet.makerLine, true);
});

test("(5) G2 theo CHÍNH dòng chào (NCC + số nguồn): dòng ghi đúng tờ theo tờ, dòng ghi ngược tờ cần xác nhận, dòng khác của cùng NCC không kéo theo", () => {
  // Cùng NCC hai trang: n201 ghi điện tử (đúng tờ), n202 ghi cơ khí (ngược tờ).
  const wp = [{ ...gov("weichai-power", 113, "Electronic Governor"), sheet: true }, gov("x-gen", 201, "Electronic"), gov("x-gen", 202, "Mechanical")];
  assert.equal(SW.govStateOf(wp, { model: "WP10D200E200" }).state, "sheet");
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { own: [{ supplierId: "x-gen", n: [201] }] }).score, SW.POINTS.governor, "dòng n201 ghi đúng tờ");
  assert.equal(SW.scoreRow({ governor: "m" }, wp, null, { own: [{ supplierId: "x-gen", n: [201] }] }).score, SW.FAIL);
  const r202 = SW.scoreRow({ governor: "e" }, wp, null, { own: [{ supplierId: "x-gen", n: [202] }] });
  assert.equal(r202.score, 0, "dòng n202 ghi ngược tờ");
  assert.ok(r202.why.includes("cần xác nhận: điều tốc (NCC của dòng ghi khác tờ hãng)"));
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { own: [{ supplierId: "x-gen", n: [203, 202] }] }).score, 0, "số nguồn phụ (also) của dòng");
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { own: [{ supplierId: "x-gen", n: [999] }] }).score, SW.POINTS.governor, "dòng không có ô điều tốc: theo tờ");
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { own: ["x-gen"] }).score, 0, "mục chuỗi (không số nguồn) = mọi trang của NCC");
  // Bảng nhiều dòng cùng số nguồn (acepow-fuan n104): ô trên dòng KHÁC có nhắc mã là của dòng khác; ô "| Governor | …" không nhắc mã vẫn của trang.
  const lE = "| APW-18 | 18 | 20 | BC184E | WP10D200E200 | 23 | 29 | T2 | Electronic", lM = "| APW-18 | 18 | 20 | BC184E | WP10D200E200 | 23 | 29 | T2 | Mechanically";
  const tb = [{ ...gov("weichai-power", 113, "Electronic Governor"), sheet: true }, { ...gov("acepow-fuan", 104, "Electronic"), line: lE }, { ...gov("acepow-fuan", 104, "Mechanically"), line: lM }];
  const row = (line) => SW.scoreRow({ governor: "e" }, tb, null, { model: "WP10D200E200", own: [{ supplierId: "acepow-fuan", n: [104], line }] }).score;
  assert.deepEqual([row(lE), row(lM)], [SW.POINTS.governor, 0], "dòng ghi Electronic theo tờ, dòng ghi Mechanically cần xác nhận");
  assert.equal(SW.scoreRow({ governor: "e" }, tb, null, { model: "WP10D200E200", own: [{ supplierId: "acepow-fuan", n: [104] }] }).score, 0, "không có chữ dòng: mọi ô của số nguồn");
  assert.equal(SW.scoreRow({ governor: "e" }, wp, null, { model: "WP10D200E200", own: [{ supplierId: "x-gen", n: [202], line: "| Prime | 200 kVA" }] }).score, 0, "tờ một động cơ: ô \"| Governor | …\" không nhắc mã vẫn của dòng");
  // Bước chấm: dòng của cấu hình (engine.src, suppliers[] có n).
  const c1 = { ...cfg("WP10D200E200", [chk("not_met")]), suppliers: [{ supplierId: "x-gen", n: 201 }] };
  govChecks(c1, [govReq()], wp);
  assert.equal(c1.checks[0].status, "met");
  const c2 = { ...cfg("WP10D200E200", [chk("met")]), suppliers: [{ supplierId: "x-gen", n: 202 }] };
  govChecks(c2, [govReq()], wp);
  assert.equal(c2.checks[0].status, "confirm");
  assert.deepEqual(c2.checks[0].govSheet.ownOther, ["x-gen"]);
  const c3 = { ...cfg("WP10D200E200", [chk("met")]), engine: { model: "WP10D200E200", src: { kind: "catalog", supplierId: "x-gen", n: 202 } } };
  govChecks(c3, [govReq()], wp);
  assert.equal(c3.checks[0].status, "confirm", "dòng động cơ của cấu hình");
});

test("(5) ca âm: tờ hãng trái nhau, mọi nguồn cùng kiểu tờ, không tờ hãng, tờ của mã khác → luật thường", () => {
  const two = [{ ...gov("m1", 1, "Electronic"), sheet: true }, { ...gov("m2", 2, "Mechanical"), sheet: true }, gov("a", 3, "Mechanical")];
  assert.equal(SW.govStateOf(two).state, "conflict");
  const same = [{ ...gov("m1", 1, "Electronic"), sheet: true }, gov("a", 3, "Electronic")];
  assert.equal(SW.govStateOf(same).state, "e");
  assert.equal(SW.govStateOf([gov("a", 1, "Electronic"), gov("b", 2, "Mechanical")], { model: "WP10D200E200" }).state, "conflict", "không có fact tờ hãng");
  assert.equal(SW.govStateOf([gov("sanq-power", 1007, "Electronic"), gov("depco-power", 2439, "Mechanical")], { model: "404D-22" }).state, "conflict", "câu tờ của 404D-22G không cho mã khác");
  // Tờ hãng thắng "NCC ghi cả hai" của nhà lắp ráp ngoài cấu hình.
  const both = [{ ...gov("weichai-power", 114, "Electronic Governor"), sheet: true }, gov("acepow-fuan", 104, "Electronic"), gov("acepow-fuan", 104, "Mechanically")];
  assert.equal(SW.govStateOf(both).state, "sheet");
  assert.equal(SW.govStateOf(both, { own: ["acepow-fuan"] }).ownOther[0], "acepow-fuan");
});

test("câu tờ hãng tường minh có nguyên văn trong sources", async () => {
  const fs = await import("node:fs");
  const C = globalThis.GenbidCatalog;
  for (const x of SW.GOV_MAKER_LINES) {
    const t = fs.readFileSync(new URL(`./sources/${x.supplierId}/${x.n}.md`, import.meta.url), "utf8");
    assert.ok(t.includes(x.line), `${x.supplierId}[${x.n}] ${x.line}`);
    assert.ok(t.includes(x.cell || x.model), `${x.supplierId}[${x.n}] ${x.model}`);
    if (x.cell) assert.ok(x.line.includes(x.cell));
    if (x.head) assert.ok(t.includes(x.head));
    if (C?.keyOf) assert.equal(SW.govKeyOf(x.model), C.keyOf(x.model));
  }
  assert.equal(SW.GOV_MAKER_LINES.length, 12);
  // 4Z3.0-G12 (trang SDEC, Khoa 15/12/2026): cơ khí; 4Z3.0-G11 / -G21 không áp (chỉ đúng mã Khoa duyệt).
  const z = [gov("genlitec", 1259, "Electronic"), gov("genlitec", 1044, "Mechanical"), gov("voltgent", 1, "Mechanical")];
  assert.deepEqual([SW.govStateOf(z, { model: "4Z3.0-G12" }).state, SW.govStateOf(z, { model: "4Z3.0-G12" }).kind], ["sheet", "m"]);
  assert.equal(SW.scoreRow({ governor: "e" }, z, null, { model: "4Z3.0-G12", own: [{ supplierId: "genlitec", n: [1259] }] }).score, 0, "dòng ghi ngược tờ");
  for (const m of ["4Z3.0-G11", "4Z3.0-G21"]) assert.notEqual(SW.govStateOf(z, { model: m }).state, "sheet", m);
  // 4BTAA3.3-G14 (tờ Cummins, điều phối 15/12/2026): cơ khí ở hai bước, chỉ đúng mã.
  const g14 = [gov("ade-power", 2055, "Electronic"), gov("ade-power", 2054, "Mechanical"), gov("younes-bros", 1, "Mechanical")];
  assert.equal(SW.govStateOf(g14, { model: "4BTAA3.3-G14" }).state, "sheet");
  assert.equal(SW.govStateOf(g14, { model: "4BTAA3.3-G14" }).kind, "m");
  assert.equal(SW.scoreRow({ governor: "m" }, g14, null, { model: "4BTAA3.3-G14", own: [{ supplierId: "younes-bros", n: [1] }] }).score, SW.POINTS.governor);
  assert.equal(SW.scoreRow({ governor: "e" }, g14, null, { model: "4BTAA3.3-G14", own: [{ supplierId: "younes-bros", n: [1] }] }).score, SW.FAIL);
  assert.notEqual(SW.govStateOf(g14, { model: "4BTAA3.3-G13" }).state, "sheet", "mã cùng họ: không áp");
  // WP4.1D66E200 (dieu-toc-52 C2): bảng cột dọc, ô điều tốc là ô thứ 3 sau ô mã trong CÙNG bản ghi (mã | xi lanh | lỗ × hành trình | điều tốc).
  const w = fs.readFileSync(new URL("./sources/weichai-power/115.md", import.meta.url), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && l !== "|");
  const i = w.indexOf("WP4.1D66E200"), h = w.indexOf("Governing System"), m = w.indexOf("Weichai Engine Model");
  assert.ok(i > 0 && h - m === 3, "tiêu đề: mã, xi lanh, lỗ × hành trình, điều tốc");
  assert.deepEqual(w.slice(i, i + 4), ["WP4.1D66E200", "4", "105×118", "Electronic Governor"]);
});

test("WP4.1D66E200 theo trang hãng weichai-power[115] (dieu-toc-52 C2): điện tử ở hai bước; NCC của dòng ghi cơ khí → cần xác nhận", () => {
  const lM = "| APW-60 | 50 | 63 | X | WP4.1D66E200 | T2 | Mechanically", lE = "| APW-60 | 50 | 63 | X | WP4.1D66E200 | T2 | Electronic";
  const f = [{ ...gov("acepow-fuan", 104, "Mechanically"), line: lM }, { ...gov("acepow-fuan", 104, "Electronic"), line: lE }, gov("sanq-power", 1, "Electronic")];
  const s = SW.govStateOf(f, { model: "WP4.1D66E200" });
  assert.equal(s.state, "sheet");
  assert.equal(s.kind, "e");
  assert.equal(s.sheet.supplierId, "weichai-power");
  const sc = (want, line) => SW.scoreRow({ governor: want }, f, null, { model: "WP4.1D66E200", own: [{ supplierId: "acepow-fuan", n: [104], line }] }).score;
  assert.deepEqual([sc("e", lE), sc("m", lE), sc("e", lM)], [SW.POINTS.governor, SW.FAIL, 0]);
  const c = { ...cfg("WP4.1D66E200", [chk("not_met")]), suppliers: [{ supplierId: "sanq-power", n: 1 }] };
  govChecks(c, [govReq()], f);
  assert.equal(c.checks[0].status, "met");
  assert.equal(c.checks[0].rule, "gov-to-hang");
  assert.equal(SW.govStateOf(f, { model: "WP4.1D80E200" }).state, "both", "mã khác cùng trang: không thêm");
});

test("(3) ca âm: ngoại lệ chỉ đúng NCC + số nguồn + giá trị; chữ MEUI ở chỗ khác vẫn là hai kiểu", () => {
  assert.equal(SW.govStateOf([gov("depco-power", 2126, "Mechanical")]).state, "m", "depco số nguồn khác: giữ");
  assert.equal(SW.govStateOf([gov("depco-power", 2256, "Electrical")]).state, "e", "cùng số nguồn, giá trị khác: giữ (không bỏ)");
  assert.equal(SW.govRead([gov("depco-power", 2256, "Electrical")]).length, 1);
  assert.equal(SW.govStateOf([gov("powerpack", 203, "Mechanic")]).state, "m");
  assert.equal(SW.govStateOf([gov("younes-bros", 1040, "Mechanically actuated electronically controlled")]).state, "both", "younes số nguồn khác: không nới luật chung");
  assert.equal(SW.govStateOf([gov("other", 1041, "Mechanically actuated electronically controlled")]).state, "both");
  for (const x of SW.GOV_EXCEPTIONS) assert.ok(x.supplierId && Number.isInteger(x.n) && x.value && x.line !== "" && x.why && x.khoa && (x.drop || x.kind === "e"), JSON.stringify(x));
  assert.deepEqual(SW.GOV_EXCEPTIONS.map((x) => `${x.supplierId}:${x.n}`), ["depco-power:2255", "depco-power:2256", "depco-power:2257", "powerpack:202", "powerpack:207", "younes-bros:1038", "younes-bros:1039", "younes-bros:1041"]);
});

test("2806C-E18TAG1A theo tờ Perkins perkins[1020] (dieu-toc-52 C1, Khoa 15/12/2026): điện tử ở hai bước; dòng fdk-energy ghi cả hai → cần xác nhận", () => {
  const K = "2806C-E18TAG1A", f = [gov("fdk-energy", 1100, "Electric/Mechanical"), gov("genlitec", 1076, "Electronic"), gov("kaihua-genset", 1065, "Electronic")];
  const s = SW.govStateOf(f, { model: K });
  assert.deepEqual([s.state, s.kind, s.sheet.supplierId, s.sheet.n, s.others], ["sheet", "e", "perkins", 1020, ["fdk-energy"]]);
  const sc = (want, own) => SW.scoreRow({ governor: want }, f, null, { model: K, own: [own] }).score;
  assert.deepEqual([sc("e", { supplierId: "genlitec", n: [1076] }), sc("m", { supplierId: "genlitec", n: [1076] }), sc("e", { supplierId: "fdk-energy", n: [1100] })], [SW.POINTS.governor, SW.FAIL, 0]);
  const c = { ...cfg(K, [chk("not_met")]), suppliers: [{ supplierId: "genlitec", n: 1076 }] };
  govChecks(c, [govReq()], f);
  assert.deepEqual([c.checks[0].status, c.checks[0].rule, c.checks[0].sourceQuote], ["met", "gov-to-hang", "| Engine ECM, engine mounted | ü | ü | ü | ü"]);
  const d = { ...cfg(K, [chk("met")]), suppliers: [{ supplierId: "fdk-energy", n: 1100 }] };
  govChecks(d, [govReq()], f);
  assert.deepEqual([d.checks[0].status, d.checks[0].confirm], ["confirm", "order"], "NCC của cấu hình ghi cả hai");
  for (const m of ["2806C-E18TAG3", "2806A-E18TAG1A", "2806C-E18TTAG6"]) assert.equal(SW.govStateOf(f, { model: m }).state, "both", `${m}: mã khác cùng tờ / cùng họ không áp`);
});
