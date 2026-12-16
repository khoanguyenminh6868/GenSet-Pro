// Cấu hình ghép dựng ở prep (goi-y-8-cau-hinh PR 1, Khoa duyệt 08/12/2026; cờ GENBID_COMPOSED, mặc định tắt).
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { composeConfigs, composedCount, composedMd, restoreComposed, composedOn, check, rankConfigs, altFit, altNeedOf, altReqsOf, COMPOSED_PROMPT, wholeSupplier, lowCtlNote, altSheetChecks, altSheetRestore, makerAltFix, rowSpell } from "./config-bot.mjs";
import { runsOf, readBundle, tmpDir } from "./fixtures/runs/regress.mjs";

const row = (key, make, sid, n, { ruled = [], score = 100, alt = null } = {}) => ({ e: { key, model: key, make }, u: { supplierId: sid, n, line: `| ${key} | ${n} |` }, a: alt ? { model: alt } : null, ruled, score });
const MAKER = [{ model: "ECP32 2L4 C", make: "Mecc Alte", supplierId: "mecc-alte", n: 1009, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];
const NEED = { kva: 80, hz: 50, volts: [400] };
const CTL = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: [{ model: "DSE7320 MKII", met: 1, total: 1, step: 73, modules: [], unclear: [] }, { model: "DSE4520", met: 0, total: 1, step: 45, modules: [], unclear: ["RS485"] }], pick: null }]]) };
const SUP = [{ id: "a", controllers: [{ model: "DSE7320 MKII", line: "Deep Sea DSE7320 MKII", src: [3001] }] }, { id: "b", controllers: [] }, { id: "dse", role: "controller_maker" }];

test("cờ GENBID_COMPOSED mặc định BẬT (Khoa 09/12/2026), chỉ \"0\" là tắt", () => {
  for (const x of [undefined, "", "1", "true", "on", "2"]) assert.equal(composedOn(x === undefined ? {} : { GENBID_COMPOSED: x }), true, String(x));
  assert.equal(composedOn({ GENBID_COMPOSED: "0" }), false);
  assert.equal(composedOn({ GENBID_COMPOSED: " 0 " }), false);
  const was = process.env.GENBID_COMPOSED;
  delete process.env.GENBID_COMPOSED; assert.equal(composedOn(), true);
  process.env.GENBID_COMPOSED = "0"; assert.equal(composedOn(), false);
  if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was;
});

test("số cấu hình ghép (câu 7): ≥ 8 động cơ NCC trọn bộ → 2, thiếu thì bù tới 8, ít nhất 2", () => {
  const fit = () => ({ state: "unknown" });
  const top = (n) => Array.from({ length: n }, (_, i) => row(`E${i}`, `X${i}`, "a", 1, { alt: "A1" }));
  assert.deepEqual(composedCount(top(9), fit), { whole: 9, count: 2 });
  assert.deepEqual(composedCount(top(3), fit), { whole: 3, count: 5 });
  assert.deepEqual(composedCount(top(7), fit), { whole: 7, count: 2 });
  assert.deepEqual(composedCount([], fit), { whole: 0, count: 8 });
  // A row ruled out, with no alternator, or whose alternator the maker's sheet proves below does not count.
  assert.equal(composedCount([row("E1", "X", "a", 1, { alt: "A", ruled: ["band"] }), row("E2", "X", "a", 1), row("E3", "X", "a", 1, { alt: "LOW" })], (m) => ({ state: m === "LOW" ? "below" : "unknown" })).whole, 0);
  // Soát #1362 N1 (PR 2): under the per-make ceiling — 11 Cummins engines (IB2600592658) are 1, Baudouin 3, another make 2.
  const cum = Array.from({ length: 11 }, (_, i) => row(`QS${i}`, "Cummins", "a", 1, { alt: "A1" }));
  assert.deepEqual(composedCount(cum, fit), { whole: 1, count: 7 });
  const mix = [...Array.from({ length: 5 }, (_, i) => row(`B${i}`, "Baudouin", "a", 1, { alt: "A1" })), ...Array.from({ length: 4 }, (_, i) => row(`Y${i}`, "Yuchai", "a", 1, { alt: "A1" })), row("B0", "Baudouin", "b", 2, { alt: "A1" })];
  assert.deepEqual(composedCount(mix, fit), { whole: 5, count: 3 });
});

test("N2 (soát #1362): BĐK ghép chọn hãng trước (hãng NCC cùng động cơ chào, rồi hãng nhiều NCC chào), rồi bậc thấp nhất trong hãng", () => {
  // InteliLite (bậc 2) và DSE4520 (bậc 45) không cùng thước: NCC của động cơ chào Deep Sea → bộ Deep Sea.
  const ctl = { names: ["RS485"], need: null, byMake: new Map([
    ["ComAp", { rows: [{ model: "InteliLite 4 AMF20", met: 1, total: 1, step: 2, modules: [], unclear: [] }], pick: null }],
    ["Deep Sea", { rows: [{ model: "DSE7320 MKII", met: 1, total: 1, step: 73, modules: [], unclear: [] }, { model: "DSE4520 MKII", met: 1, total: 1, step: 45, modules: [], unclear: [] }], pick: null }]]) };
  const facts = new Map([["controller:DSE4520MKII", [{ supplierId: "dse", n: 1001, line: "x" }]], ["controller:DSE7320MKII", [{ supplierId: "dse", n: 1002, line: "x" }]], ["controller:INTELILITE4AMF20", [{ supplierId: "comap", n: 1003, line: "x" }]]]);
  const sup = [{ id: "a", controllers: [{ brand: "Deep Sea", model: "DSE6120", line: "Deep Sea DSE6120", src: [1] }] }, { id: "b", controllers: [] },
    { id: "c", controllers: [{ brand: "ComAp", model: "AMF25", line: "ComAp AMF25", src: [2] }] }, { id: "d", controllers: [{ brand: "ComAp", model: "AMF20", line: "ComAp AMF20", src: [3] }] },
    { id: "dse", role: "controller_maker" }, { id: "comap", role: "controller_maker" }];
  // ten-bdk-dung-may: "NCC của động cơ chào" chỉ khi dòng / trang của máy đó ghi bộ điều khiển → dòng E1 của a ghi DSE6120.
  const e1 = row("E1", "X", "a", 1);
  e1.u.line = "| E1 | 1 | Deep Sea DSE6120 |";
  const r = composeConfigs({ rows: [e1, row("E2", "Y", "b", 2)], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts });
  // E1: a (row of E1) offers Deep Sea → DSE4520 MKII, the lowest of Deep Sea, from the maker's sheet (a offers no full one).
  assert.equal(r.configs.find((c) => c.engine.model === "E1").controller.model, "DSE4520 MKII");
  // E2: b offers none → the make most suppliers of the run offer (ComAp: c, d) → InteliLite.
  assert.equal(r.configs.find((c) => c.engine.model === "E2").controller.model, "InteliLite 4 AMF20");
});

test("chỉ động cơ có dòng qua mọi luật, trần mỗi hãng, BĐK NCC cùng động cơ chào trước rồi tờ hãng", () => {
  const rows = [
    row("QSB5-G3", "Cummins", "a", 101), row("QSB5-G4", "Cummins", "a", 102), // Cummins: 1
    row("4M11G90/5", "Baudouin", "b", 201), row("4M06G20/5", "Baudouin", "b", 202), row("4M10G88/5", "Baudouin", "b", 203), row("4M11G99/5", "Baudouin", "b", 204), // Baudouin: 3
    row("OUT", "Yuchai", "a", 301, { ruled: ["band"] }), row("NEG", "Yuchai", "a", 302, { score: -10 }),
  ];
  const facts = new Map([["controller:DSE7320MKII", [{ supplierId: "dse", n: 1016, line: "x" }]]]);
  const r = composeConfigs({ rows, top: [], need: NEED, makerList: MAKER, ctlRows: CTL, suppliers: SUP, facts });
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["QSB5-G3", "4M11G90/5", "4M06G20/5", "4M10G88/5"]);
  for (const c of r.configs) {
    assert.equal(c.composed, true); assert.match(c.composedId, /^G\d$/);
    assert.equal(c.alternator.fromMaker, true); assert.equal(c.alternator.src.kind, "maker");
    assert.ok(c.suppliers.length >= 1 && c.suppliers.length <= 5); // ncc-5-bdk (Khoa 16/12/2026): tối đa 5 (trước 3)
    assert.ok(c.gaps.some((g) => /chưa NCC nào chào trọn bộ/.test(g)));
  }
  // ten-bdk-dung-may (Khoa 13/12/2026 quyết 2; trước: a "chào" cho mọi động cơ, kể cả động cơ của b qua tầng "NCC khác của lượt"):
  // a ghi DSE7320 MKII ở trang bộ điều khiển [3001], không ở dòng / trang của máy nào → câu chung: tờ hãng, ghi "NCC a có dùng".
  for (const c of r.configs.slice(0, 2)) assert.deepEqual(c.controller.src, { kind: "maker", supplierId: "dse", n: 1016 });
  assert.match(r.configs[0].composedWhy.controller, /NCC a có dùng DSE7320 MKII, chưa rõ cho máy này, cần hỏi/);
  assert.ok(r.configs[1].suppliers.every((s) => s.supplierId === "b"));
  // Soát #1584 N3: cấu hình của b (a không có dòng động cơ đó) không hỏi a "có lắp cho tổ máy này không".
  assert.doesNotMatch(r.configs[1].composedWhy.controller, /NCC a/);
  assert.ok(!r.configs[1].gaps.some((x) => /NCC a/.test(x)), r.configs[1].gaps.join(" | "));
  // Dòng QSB5-G3 của a ghi chính bộ đó → a chào cho máy này; động cơ của b (a không có dòng) vẫn theo tờ hãng.
  const rowsA = rows.map((x) => (x.e.key === "QSB5-G3" ? { ...x, u: { ...x.u, line: "| QSB5-G3 | 101 | Deep Sea DSE7320 MKII |" } } : x));
  const rA = composeConfigs({ rows: rowsA, top: [], need: NEED, makerList: MAKER, ctlRows: CTL, suppliers: SUP, facts });
  assert.deepEqual(rA.configs[0].controller.src, { kind: "controller", supplierId: "a", n: 3001, line: "Deep Sea DSE7320 MKII" });
  assert.equal(rA.configs[0].suppliers[0].supplierId, "a");
  assert.match(rA.configs[0].composedWhy.controller, /NCC a chào cho máy này/);
  assert.deepEqual(rA.configs[1].controller.src, { kind: "maker", supplierId: "dse", n: 1016 });
  // No supplier of the run offers it → the maker's sheet.
  const r2 = composeConfigs({ rows: rows.filter((x) => x.u.supplierId === "b"), top: [], need: NEED, makerList: MAKER, ctlRows: CTL, suppliers: SUP, facts });
  assert.deepEqual(r2.configs[0].controller.src, { kind: "maker", supplierId: "dse", n: 1016 });
  // DSE4520 meets 0 / 1: never chosen.
  assert.ok(!r.configs.some((c) => /4520/.test(c.controller?.model || "")));
  const md = composedMd(r);
  assert.match(md, /## Cấu hình ghép \(code dựng, chưa NCC nào chào trọn bộ\) — 4 cấu hình/);
  assert.ok(!md.includes("composedWhy"));
});

// A rating line of a maker's sheet as sourceRatings reads it.
const rt = (model, volt, kVA) => ({ part: "alternator", hz: 50, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId: "mk", n: 1001, model });
const RT2 = { alt: new Map([["HCI544D", [rt("HCI544D", 400, 100)]], ["OWN1", [rt("OWN1", 400, 120)]], ["HV1", [rt("HV1", 440, 150), rt("HV1", 660, 150)]], ["LOW1", [rt("LOW1", 400, 50)]]]) };

test("L2 (Q1a): đầu phát trên chính dòng của động cơ không thành ghép; đầu phát NCC khác chào (tờ hãng đạt) trước tờ hãng", () => {
  const rows = [
    row("E1", "X", "a", 1, { alt: "OWN1" }), // E1 + OWN1 on one row: a supplier's whole configuration
    row("E2", "Y", "b", 2, { alt: "HCI544D" }), // HCI544D offered by b on E2's row
  ];
  const r = composeConfigs({ rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP });
  const e1 = r.configs.find((c) => c.engine.model === "E1"), e2 = r.configs.find((c) => c.engine.model === "E2");
  // E1 takes HCI544D of b (another engine's row), the closest proven kVA (100 < 120), never its own OWN1.
  assert.equal(e1.alternator.model, "HCI544D");
  assert.deepEqual(e1.alternator.src, { kind: "catalog", supplierId: "b", n: 2, line: "| E2 | 2 |" });
  assert.match(e1.composedWhy.alternator, /không phải dòng của E1/);
  assert.ok(e1.suppliers.every((s) => s.supplierId === "a"), "NCC của cấu hình là NCC có dòng của động cơ");
  // E2: HCI544D is on its own row → OWN1 of a (E1's row).
  assert.equal(e2.alternator.model, "OWN1");
  // No configuration has an alternator on a row of its own engine.
  for (const c of r.configs) assert.ok(!rows.some((x) => x.e.key === c.engine.model && x.a?.model === c.alternator.model));
  // A row of E1 outside this run (ruled out, or a supplier outside the origin group) naming HCI544D also counts: E1 takes OWN1? no —
  // OWN1 is on E1's own row too, so the makers' sheet.
  const uses = new Map([["E1", [{ supplierId: "z", n: 9, line: "| G9 | E1 | Stamford HCI544D |", other: "Stamford HCI544D" }]]]);
  const r2 = composeConfigs({ rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP, engineUses: uses });
  assert.equal(r2.configs.find((c) => c.engine.model === "E1").alternator.model, MAKER[0].model);
  // L2b (soát lần 2): a one-model sheet (depco-power "GenSet Model DPK-DC-550", rows in u.lines) offering E2 with HCI544D / OWN1 as
  // options: no row `line`, the sheet's rows say it. E2 then has no offered alternator left → the makers' sheet.
  const sheet = new Map([["E2", [{ supplierId: "depco", n: 2001, line: "", lines: { rows: ["| GenSet Model | DPK-DC-550 |", "| Engine Model | E2 |", "| Alternator | DPC354D/ OWN1/ HCI544D |"] } }]]]);
  const r3 = composeConfigs({ rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP, engineUses: sheet });
  assert.equal(r3.configs.find((c) => c.engine.model === "E2").alternator.model, MAKER[0].model);
});

test("L4: tờ không có điện áp HSMT thì không tính đạt (về tờ hãng); dưới mức vẫn là dưới mức", () => {
  assert.equal(altFit(RT2, NEED, "HV1").state, "unknown");
  assert.equal(altFit(RT2, NEED, "HCI544D").state, "ok");
  assert.equal(altFit(RT2, NEED, "LOW1").state, "below");
  assert.equal(altFit(RT2, { ...NEED, volts: [] }, "HV1").state, "ok", "HSMT không nêu điện áp: mọi điện áp của tờ");
  const r = composeConfigs({ rows: [row("E1", "X", "a", 1), row("E2", "Y", "b", 2, { alt: "HV1" })], need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP });
  assert.equal(r.configs.find((c) => c.engine.model === "E1").alternator.model, MAKER[0].model);
});

test("L1: gói hai cỡ (kiểu IB2600592684 30 / 500 kVA) lấy mức đầu phát theo đúng cỡ của lượt", () => {
  // Dòng Phân tích giả theo dạng của gói hai cỡ (không chép chữ HSMT): dòng công suất của cả hai cỡ.
  const specs = [
    { item: "Tổ 500kVA - Đầu phát", requirement: "Công suất đầu phát liên tục 500kVA tại 400V" },
    { item: "Tổ 30kVA - Đầu phát", requirement: "Công suất đầu phát liên tục 30kVA" },
    { item: "Tần số", requirement: "50Hz" },
  ];
  const sizes = [{ label: "30 kVA", cap: { value: 30, unit: "kVA" } }, { label: "500 kVA", cap: { value: 500, unit: "kVA" } }];
  for (const s of sizes) {
    const need = altNeedOf(altReqsOf(specs, { size: s, sizes }), { cap: s.cap });
    assert.equal(need.kva, s.cap.value, `cỡ ${s.label}`);
  }
  // One size: the analysis' lines count as before (the largest).
  const one = altNeedOf(altReqsOf(specs, null), { cap: { value: 30, unit: "kVA" } });
  assert.equal(one.kva, 500);
});

test("L3: lời dặn cấu hình ghép chỉ nối vào prompt.md khi lượt có cấu hình ghép; config-prompt.md không nói tới", () => {
  const p = fs.readFileSync(new URL("./config-prompt.md", import.meta.url), "utf8");
  assert.ok(!/composed|Cấu hình ghép/i.test(p));
  assert.match(COMPOSED_PROMPT, /Put EVERY one of them in `configs`/);
  const src = fs.readFileSync(new URL("./config-bot.mjs", import.meta.url), "utf8");
  assert.match(src, /config-prompt\.md"\), "utf8"\) \+ \(composed\?\.configs\.length \? COMPOSED_PROMPT : ""\)/);
});

test("không đầu phát nào (không tờ hãng, NCC không chào) → không ghép; không BĐK đủ → không BĐK", () => {
  const r = composeConfigs({ rows: [row("E1", "X", "a", 1)], need: NEED, makerList: [], ctlRows: null, suppliers: SUP });
  assert.equal(r.configs.length, 0);
  const r2 = composeConfigs({ rows: [row("E1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: null, suppliers: SUP });
  assert.equal(r2.configs.length, 1); assert.equal(r2.configs[0].controller, undefined);
});

test("restoreComposed: bộ phận đặt lại theo code, cấu hình ghép agent tự tạo bị bỏ, không composed.json thì bỏ hết", () => {
  const g = composeConfigs({ rows: [row("E1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: CTL, suppliers: SUP }).configs;
  const res = { configs: [{ rank: 1, engine: { model: "K" } }, { ...structuredClone(g[0]), rank: 2, engine: { model: "SỬA" }, gaps: ["agent"] }, { rank: 3, composed: true, composedId: "G9", engine: { model: "BỊA" } }] };
  const problems = [];
  restoreComposed(res, g.map(({ composedWhy, ...c }) => c), problems);
  assert.deepEqual(res.configs.map((c) => c.engine.model), ["K", "E1"]);
  assert.ok(res.configs[1].gaps.includes("agent") && res.configs[1].gaps.some((x) => /trọn bộ/.test(x)));
  assert.ok(problems.some((p) => /G9/.test(p)));
  // L6: one the code built that the agent left out is named.
  const p3 = [];
  restoreComposed({ configs: [{ rank: 1, engine: { model: "K" } }] }, g.map(({ composedWhy, ...c }) => c), p3);
  assert.ok(p3.some((p) => /G1 .*agent không đưa vào kết quả/.test(p)), p3.join("; "));
  const res2 = { configs: [{ rank: 1, engine: { model: "K" } }, { rank: 2, composed: true, composedId: "G1", engine: { model: "E1" } }] };
  restoreComposed(res2, null, []);
  assert.deepEqual(res2.configs.map((c) => c.engine.model), ["K"]);
});

test("check: cấu hình ghép giữ bộ phận, không bị cắt khỏi 8, không sinh bản sao; không truyền composed thì y như cũ", () => {
  const r = runsOf("config").find((x) => x.tender === "IB2600603983"), b = readBundle(r.input), dir = tmpDir("composed");
  try {
    for (const [f, text] of Object.entries(b.sources || {})) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
    const opts = { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, sourcesDir: dir };
    // A composed configuration made of the first configuration's parts (a maker controller would give a copy if it were not composed).
    const base = b.result.configs[0], comp = { composedId: "G1", composed: true, engine: structuredClone(base.engine), alternator: structuredClone(base.alternator), controller: structuredClone(base.controller), suppliers: structuredClone(base.suppliers), gaps: ["Cấu hình ghép: chưa NCC nào chào trọn bộ"] };
    const res = structuredClone(b.result);
    while (res.configs.length < 8) res.configs.push(structuredClone(res.configs[res.configs.length - 1]));
    res.configs.push({ ...structuredClone(comp), rank: 99, alternator: { model: "AGENT SỬA" }, checks: structuredClone(base.checks) });
    const out = check(res, { ...opts, composed: [comp] });
    const g = out.result.configs.find((c) => c.composed);
    assert.ok(g, "cấu hình ghép không bị cắt");
    assert.equal(g.alternator.model, base.alternator.model);
    assert.ok(!out.result.configs.some((c) => c.ctlTwin && c.composed));
    // Without `composed` (rerun of a saved result): left as it is, same as before for the others.
    const plain = check(structuredClone(b.result), opts).result;
    rankConfigs(plain);
    const again = check(structuredClone(b.result), { ...opts }).result;
    rankConfigs(again);
    assert.deepEqual(plain.configs.map((c) => c.engine?.model), again.configs.map((c) => c.engine?.model));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------- PR 2: một danh sách 8 (cờ bật) ----------
const withFlag = (on, fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = on ? "1" : "0"; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const NAMES = ["ALPHA", "BRAVO", "CHARLIE", "DELTA", "ECHO", "FOXTROT", "GOLF", "HOTEL", "INDIA", "JULIET", "KILO", "LIMA"];
const cfg = (model, make, { bad = 0, ...rest } = {}) => ({ engine: { model, make }, alternator: { model: `ALT-${model}` }, controller: { model: "DSE7320 MKII" }, suppliers: [{ supplierId: "s" }],
  checks: [{ item: "Công suất", part: "engine", status: "met" }, ...Array.from({ length: bad }, (_, i) => ({ item: `Đầu phát ${i}`, part: "alternator", status: "not_met" }))], ...rest });
const rank = (configs, on) => withFlag(on, () => rankConfigs({ requirements: [], configs: structuredClone(configs) }));

test("PR 2 câu 1(a): cùng điểm thì NCC trọn bộ trước cấu hình ghép / bộ phận tờ hãng; cờ tắt giữ thứ tự cũ", () => {
  const list = [cfg("ALPHA", "M1", { composed: true, composedId: "G1" }), cfg("BRAVO", "M2", { alternator: { model: "ALT-B", fromMaker: true, src: { kind: "maker" } } }), cfg("CHARLIE", "M3")];
  assert.deepEqual(rank(list, true).configs.map((c) => c.engine.model), ["CHARLIE", "ALPHA", "BRAVO"]);
  assert.deepEqual(rank(list, false).configs.map((c) => c.engine.model), ["ALPHA", "BRAVO", "CHARLIE"]);
  // bo-khong-dat (Khoa 13/12/2026): NCC trọn bộ có không đạt bị bỏ, cấu hình ghép đạt còn lại.
  const kept = rank([cfg("CHARLIE", "M3", { bad: 1 }), list[0]], true);
  assert.deepEqual(kept.configs.map((c) => c.engine.model), ["ALPHA"]);
  assert.deepEqual(kept.dropped.map((d) => d.name), ["M3 CHARLIE"]);
});

test("PR 2: rankConfigs giữ 8 khi cờ bật (cấu hình giữ từ Tìm NCC ngoài 8); cờ tắt không cắt", () => {
  // bo-khong-dat (Khoa 13/12/2026): mọi cấu hình đạt (cấu hình không đạt bị bỏ trước, kể cả cấu hình giữ từ Tìm NCC: ca dưới).
  const list = NAMES.slice(0, 10).map((m, i) => cfg(m, `M${i}`));
  list.push(cfg("KILO", "MK", { keptFind: true }));
  const on = rank(list, true).configs;
  assert.equal(on.length, 9);
  assert.deepEqual(on.map((c) => c.engine.model), [...NAMES.slice(0, 8), "KILO"]);
  assert.equal(rank(list, false).configs.length, 11);
  const bad = rank([...list.slice(0, 10), cfg("KILO", "MK", { keptFind: true, bad: 2 })], true);
  assert.deepEqual(bad.configs.map((c) => c.engine.model), NAMES.slice(0, 8));
  assert.deepEqual(bad.dropped.map((d) => d.name), ["MK KILO"]);
});

test("PR 2 trần mềm: cấu hình vượt trần hãng giữ khi cấu hình thay chỗ có thêm không đạt, hoặc không có cấu hình thay; chạy lại y nguyên", () => {
  // Yuchai trần 2: Y3 (0 không đạt) bị trần; cấu hình thay chỗ (cuối 8) có 1 không đạt → Y3 giữ.
  const list = [cfg("YC1", "Yuchai"), cfg("YC2", "Yuchai"), cfg("YC3", "Yuchai"), ...NAMES.slice(0, 5).map((m, i) => cfg(m, `M${i}`)), cfg("GOLF", "M6", { bad: 1 }), cfg("HOTEL", "M7", { bad: 1 })];
  const on = rank(list, true);
  assert.deepEqual(on.configs.map((c) => c.engine.model), ["YC1", "YC2", "YC3", ...NAMES.slice(0, 5)]);
  assert.deepEqual(withFlag(true, () => rankConfigs(structuredClone(on))).configs.map((c) => c.engine.model), on.configs.map((c) => c.engine.model));
  // Cấu hình thay chỗ ngang điểm (0 không đạt) → trần giữ như cũ.
  const eq = [cfg("YC1", "Yuchai"), cfg("YC2", "Yuchai"), cfg("YC3", "Yuchai"), ...NAMES.slice(0, 6).map((m, i) => cfg(m, `M${i}`))];
  assert.deepEqual(rank(eq, true).configs.map((c) => c.engine.model), ["YC1", "YC2", ...NAMES.slice(0, 6)]);
  // Dưới 8, không cấu hình nào thay chỗ → giữ; cờ tắt: trần cứng.
  const few = [cfg("YC1", "Yuchai"), cfg("YC2", "Yuchai"), cfg("YC3", "Yuchai"), cfg("ALPHA", "M0")];
  assert.equal(rank(few, true).configs.length, 4);
  assert.equal(rank(few, false).configs.length, 3);
  // Trần 3 cấu hình / động cơ vẫn cứng.
  const eng = ["A1", "A2", "A3", "A4"].map((a) => ({ ...cfg("ALPHA", "Yuchai"), alternator: { model: a } }));
  assert.equal(rank(eng, true).configs.length, 3);
});

test("PR 2: ghi chú số NCC trọn bộ / ghép, và câu 'Không có model NCC nào đạt…' khi đúng; chạy lại không nhân đôi", () => {
  // bo-khong-dat (Khoa 13/12/2026): ALPHA (không đạt) bị bỏ, danh sách còn cấu hình ghép.
  const r = rank([cfg("ALPHA", "M1", { bad: 1 }), cfg("BRAVO", "M2", { composed: true, composedId: "G1" })], true);
  assert.ok(r.notes.includes("Danh sách 1 cấu hình: 0 NCC chào trọn bộ, 1 cấu hình ghép (code ghép, hoặc có bộ phận theo tài liệu hãng)."), r.notes.join(" | "));
  assert.ok(r.notes.some((n) => /^Không có model NCC nào đạt mọi yêu cầu bắt buộc: không có cấu hình NCC chào trọn bộ nào; xem cấu hình ghép\.$/.test(n)));
  assert.ok(r.notes.some((n) => /^Đã bỏ 1 cấu hình không đạt yêu cầu bắt buộc: M1 ALPHA/.test(n)));
  const again = withFlag(true, () => rankConfigs(structuredClone(r)));
  assert.deepEqual(again.notes, r.notes);
  assert.ok(!rank([cfg("ALPHA", "M1")], true).notes.some((n) => /^Không có model NCC/.test(n)));
  assert.equal(rank([cfg("ALPHA", "M1")], false).notes, undefined);
});

test("PR 2: check cờ bật không cắt 8 trước rankConfigs; rankConfigs giữ 8; cờ tắt y như cũ", () => {
  const r = runsOf("config").find((x) => x.tender === "IB2600603983"), b = readBundle(r.input), dir = tmpDir("composed8");
  try {
    for (const [f, text] of Object.entries(b.sources || {})) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
    const opts = { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, sourcesDir: dir };
    const res = structuredClone(b.result);
    const n0 = res.configs.length;
    const off = withFlag(false, () => check(structuredClone(res), opts).result);
    const on = withFlag(true, () => check(structuredClone(res), opts).result);
    assert.ok(off.configs.length <= 8);
    // PR 3: cờ bật không còn bản sao BĐK; mọi cấu hình không phải bản sao của cờ tắt vẫn còn.
    assert.ok(!on.configs.some((c) => c.ctlTwin));
    assert.ok(on.configs.length >= off.configs.filter((c) => !c.ctlTwin).length, `${on.configs.length} < ${off.configs.length} (${n0})`);
    withFlag(true, () => rankConfigs(on));
    assert.ok(on.configs.filter((c) => !c.keptFind && !c.keptWeb).length <= 8);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------- PR 3 (Khoa 08/12/2026: bỏ bản sao BĐK, "BĐK thấp nhất đủ" thành ghi chú, makerAltFix lên prep; soát #1372 S1 / S2) ----------

test("PR 3 S1 (soát #1372, ca IB2600626251): cùng hãng cùng bậc thì AMF trước 'chỉ tự khởi động', rồi bộ 'thấp nhất đủ' (pick), rồi tên", () => {
  // DSE7310 MKII (chỉ tự khởi động) và DSE7320 MKII (AMF) cùng bậc 73: tên xếp trước là 7310, nhưng phải chọn 7320.
  const ctl = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: [
    { model: "DSE7310 MKII", kind: "start", met: 1, total: 1, step: 73, modules: [], unclear: [] },
    { model: "DSE7320 MKII", kind: "amf", met: 1, total: 1, step: 73, modules: [], unclear: [] }], pick: null }]]) };
  const facts = new Map([["controller:DSE7310MKII", [{ supplierId: "dse", n: 1015, line: "x" }]], ["controller:DSE7320MKII", [{ supplierId: "dse", n: 1016, line: "x" }]]]);
  const sup = [{ id: "a", controllers: [] }, { id: "dse", role: "controller_maker" }];
  const r = composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts });
  assert.equal(r.configs[0].controller.model, "DSE7320 MKII");
  // Cùng loại, cùng bậc: bộ catalog.md đánh "thấp nhất đủ" (pick) trước tên.
  const rows2 = [{ model: "DSE7310 MKII", kind: "amf", met: 1, total: 1, step: 73, modules: [], unclear: [] }, { model: "DSE7320 MKII", kind: "amf", met: 1, total: 1, step: 73, modules: [], unclear: [] }];
  const ctl2 = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: rows2, pick: rows2[1] }]]) };
  assert.equal(composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl2, suppliers: sup, facts }).configs[0].controller.model, "DSE7320 MKII");
  // Bậc thấp hơn vẫn trước loại (luật "thấp nhất" không đổi).
  const rows3 = [{ model: "DSE6120 MKIII", kind: "amf", met: 1, total: 1, step: 61, modules: [], unclear: [] }, ...ctl.byMake.get("Deep Sea").rows];
  facts.set("controller:DSE6120MKIII", [{ supplierId: "dse", n: 1010, line: "x" }]);
  const ctl3 = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: rows3, pick: null }]]) };
  assert.equal(composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl3, suppliers: sup, facts }).configs[0].controller.model, "DSE6120 MKIII");
});

test("PR 3 S2 (soát #1372): 'NCC chào trọn bộ' phải đủ động cơ, đầu phát, BĐK, không bộ phận tờ hãng, không ghép", () => {
  const p = (model, src = { kind: "catalog", supplierId: "a" }) => ({ model, src });
  assert.equal(wholeSupplier({ engine: p("E"), alternator: p("A"), controller: p("C") }), true);
  assert.equal(wholeSupplier({ engine: p("E"), alternator: p("A") }), false, "thiếu BĐK");
  assert.equal(wholeSupplier({ engine: p("E"), controller: p("C") }), false, "thiếu đầu phát");
  assert.equal(wholeSupplier({ engine: p("E"), alternator: null, controller: p("C") }), false);
  assert.equal(wholeSupplier({ engine: p("E"), alternator: { model: "", src: {} }, controller: p("C") }), false);
  assert.equal(wholeSupplier({ engine: p("E"), alternator: { ...p("A"), fromMaker: true }, controller: p("C") }), false);
  assert.equal(wholeSupplier({ engine: p("E"), alternator: p("A"), controller: p("C", { kind: "maker", supplierId: "dse" }) }), false);
  assert.equal(wholeSupplier({ composed: true, engine: p("E"), alternator: p("A"), controller: p("C") }), false);
  // Ghi chú danh sách: cấu hình thiếu bộ phận không đếm là "NCC chào trọn bộ" mà đếm riêng.
  const reqs = [{ item: "Công suất", requirement: "x", part: "genset", level: "core" }];
  const met = [{ item: "Công suất", status: "met", part: "genset" }];
  const res = { requirements: reqs, configs: [
    { rank: 1, engine: p("E1"), alternator: p("A1"), controller: p("C1"), suppliers: [{ supplierId: "a" }], checks: met },
    { rank: 2, engine: { ...p("E2"), make: "Y" }, alternator: p("A2"), suppliers: [{ supplierId: "b" }], checks: met }] };
  withFlag(true, () => rankConfigs(res));
  assert.ok(res.notes.some((n) => /^Danh sách 2 cấu hình: 1 NCC chào trọn bộ, 0 cấu hình ghép .*, 1 cấu hình thiếu đầu phát \/ bộ điều khiển\.$/.test(n)), res.notes.join(" | "));
});

test("PR 4 S6 (soát #1372): cấu hình có bộ phận tìm trên internet không là 'NCC chào trọn bộ', ghi chú đếm riêng", () => {
  const p = (model, src = { kind: "catalog", supplierId: "a" }) => ({ model, src });
  const web = { kind: "internet", url: "https://x.example/a", file: "web/1.txt" };
  assert.equal(wholeSupplier({ engine: p("E", web), alternator: p("A", web), controller: p("C", web) }), false);
  assert.equal(wholeSupplier({ engine: p("E"), alternator: p("A"), controller: p("C"), genset: p("G", web) }), false, "tổ máy internet");
  const reqs = [{ item: "Công suất", requirement: "x", part: "genset", level: "core" }];
  const met = [{ item: "Công suất", status: "met", part: "genset" }];
  const res = { requirements: reqs, configs: [
    { rank: 1, engine: p("E1", web), alternator: p("A1", web), controller: p("C1", web), suppliers: [], checks: met },
    { rank: 2, engine: { ...p("E2"), make: "Y" }, alternator: p("A2"), controller: p("C2"), suppliers: [{ supplierId: "b" }], checks: met }] };
  withFlag(true, () => rankConfigs(res));
  assert.ok(res.notes.some((n) => /^Danh sách 2 cấu hình: 1 NCC chào trọn bộ, 0 cấu hình ghép .*, 1 cấu hình tìm trên internet\.$/.test(n)), res.notes.join(" | "));
  // Cùng điểm: NCC trọn bộ đứng trước cấu hình internet.
  assert.deepEqual(res.configs.map((c) => c.engine.model), ["E2", "E1"]);
});

test("soát #1391 N1: câu 'Không có model NCC nào đạt…' chỉ nói 'xem cấu hình ghép' khi danh sách có cấu hình ghép", () => {
  const p = (model, src = { kind: "catalog", supplierId: "a" }) => ({ model, src });
  const web = { kind: "internet", url: "https://x.example/a", file: "web/1.txt" };
  const reqs = [{ item: "Công suất", requirement: "x", part: "genset", level: "core" }];
  const bad = [{ item: "Công suất", status: "not_met", part: "genset" }];
  const noNote = (configs) => { const res = { requirements: reqs, configs }; withFlag(true, () => rankConfigs(res)); return res.notes.find((n) => /^Không có model NCC/.test(n)); };
  // Ca 594596 #1: 0 NCC trọn bộ, 0 ghép, 2 internet.
  assert.equal(noNote([
    { rank: 1, engine: p("E1", web), alternator: p("A1", web), controller: p("C1", web), suppliers: [], checks: bad },
    { rank: 2, engine: { ...p("E2", web), make: "Y" }, alternator: p("A2", web), controller: p("C2", web), suppliers: [], checks: bad }]),
  "Không có model NCC nào đạt mọi yêu cầu bắt buộc: không có cấu hình NCC chào trọn bộ nào.");
  // NCC trọn bộ không đạt + cấu hình thiếu bộ phận: cũng không có cấu hình ghép.
  assert.equal(noNote([
    { rank: 1, engine: p("E1"), alternator: p("A1"), controller: p("C1"), suppliers: [{ supplierId: "a" }], checks: bad },
    { rank: 2, engine: { ...p("E2"), make: "Y" }, alternator: p("A2"), suppliers: [{ supplierId: "b" }], checks: bad }]),
  // bo-khong-dat (Khoa 13/12/2026): cấu hình NCC trọn bộ không đạt bị bỏ nên vế "đều có điểm không đạt" không còn xảy ra.
  "Không có model NCC nào đạt mọi yêu cầu bắt buộc: không có cấu hình NCC chào trọn bộ nào.");
});

test("PR 3: 'BĐK thấp nhất đủ' thành ghi chú trên thẻ (offerNote + lowCtl), không là cấu hình; chạy lại y nguyên; không có thì xoá", () => {
  const c = { controller: { model: "DSE8610 MKII", src: { kind: "controller", supplierId: "a" }, offerNote: "cũ" } };
  const t = { controller: { model: "DSE7320 MKII", src: { kind: "maker", supplierId: "dse", n: 1016 } }, ctlTwin: { of: "DSE8610 MKII", by: [] } };
  lowCtlNote(c, t);
  assert.deepEqual(c.controller.lowCtl, { model: "DSE7320 MKII", by: [], fromMaker: true });
  assert.match(c.controller.offerNote, /^Có bộ điều khiển thấp hơn đủ mọi chức năng truyền thông HSMT nêu: DSE7320 MKII \(theo tài liệu hãng, NCC chưa chào\); cần xác nhận các chức năng khác của DSE7320 MKII/);
  const once = JSON.stringify(c);
  lowCtlNote(c, t);
  assert.equal(JSON.stringify(c), once);
  lowCtlNote(c, { controller: { model: "DSE7320 MKII", src: { kind: "controller", supplierId: "b" } }, ctlTwin: { by: ["b"] } });
  assert.match(c.controller.offerNote, /DSE7320 MKII \(NCC b chào\)/);
  lowCtlNote(c, null);
  assert.equal(c.controller.offerNote, undefined); assert.equal(c.controller.lowCtl, undefined);
});

test("PR 3: đầu phát NCC chào mà tờ hãng chứng minh dưới mức → check công suất 'không đạt theo tờ hãng'; khôi phục check agent khi chạy lại", () => {
  const reqs = [{ item: "Công suất đầu phát", requirement: "≥ 100 kVA", quote: "q", code: "alt_power", part: "alternator", level: "core" }];
  const below = { kva: 100, max: 80, label: "Cont. H 125/40 °C", why: "80 kVA ở cột Cont. H 125/40 °C < 100 kVA cần", lines: ["| UCI274C | 80 |"], src: { supplierId: "stamford-avk-china", n: 1030 } };
  const agent = { item: "Công suất đầu phát", requirement: "≥ 100 kVA", status: "met", part: "alternator", offered: "100 kVA", sourceQuote: "dòng NCC" };
  const c = { alternator: { model: "UCI274C", src: { kind: "catalog", supplierId: "a" }, sheetBelow: below }, checks: [structuredClone(agent)] };
  altSheetChecks(c, reqs);
  assert.equal(c.checks.length, 1);
  const x = c.checks[0];
  assert.equal(x.status, "not_met"); assert.equal(x.rule, "dau-phat-to-hang"); assert.equal(x.altSheet, true);
  // Soát #1391 N4: không có số nguồn "[n]" trong chữ hiển thị; số nguồn ở `sheetSrc`.
  assert.match(x.note, /^Không đạt theo tờ hãng: 80 kVA ở cột .* < 100 kVA cần \(tờ stamford-avk-china\)\./);
  assert.doesNotMatch(x.note, /\[\d+\]/);
  assert.equal(x.sheetSrc.n, 1030);
  assert.deepEqual(x.altSheetWas, agent);
  // Chạy lại: khôi phục rồi ghi lại → y nguyên; hết sheetBelow → check của agent.
  const once = JSON.stringify(c);
  altSheetRestore(c); altSheetChecks(c, reqs);
  assert.equal(JSON.stringify(c), once);
  altSheetRestore(c); delete c.alternator.sheetBelow; altSheetChecks(c, reqs);
  assert.deepEqual(c.checks, [agent]);
  // Không có check của agent: code thêm, chạy lại thì bỏ.
  const d = { alternator: { model: "UCI274C", src: { kind: "catalog" }, sheetBelow: below }, checks: [] };
  altSheetChecks(d, reqs);
  assert.equal(d.checks.length, 1); assert.equal(d.checks[0].altSheetWas, undefined);
  altSheetRestore(d);
  assert.deepEqual(d.checks, []);
  // Đầu phát theo tờ hãng (cấu hình ghép) không bao giờ bị ghi.
  const e = { alternator: { model: "X", fromMaker: true, sheetBelow: below }, checks: [] };
  altSheetChecks(e, reqs);
  assert.deepEqual(e.checks, []);
});

test("PR 3 (makerAltFix lên prep): động cơ có dòng trong 30 dòng ghi đầu phát tờ hãng chứng minh dưới mức được dựng ghép trước", () => {
  const rows = [row("E1", "X", "a", 1), row("E2", "Y", "b", 2, { alt: "LOW1" }), row("E3", "Z", "c", 3)];
  // Không có 30 dòng: thứ tự dòng.
  assert.deepEqual(composeConfigs({ rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP }).configs.map((c) => c.engine.model), ["E1", "E2", "E3"]);
  // E2 trong 30 dòng ghi LOW1 (tờ hãng 50 kVA < 80): bản sửa của nó (E2 + đầu phát đạt) dựng trước.
  const r = composeConfigs({ rows, top: rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP, max: 8 });
  assert.equal(r.configs[0].engine.model, "E2");
  assert.notEqual(r.configs[0].alternator.model, "LOW1");
});

// ---------- PR 3b (soát #1381 N1–N4) ----------

test("PR 3b N1: động cơ có dòng trong 30 dòng KHÔNG ghi đầu phát cũng được dựng ghép, sau nhóm 'dưới mức', trước phần còn lại", () => {
  const rows = [row("E1", "X", "a", 1), row("E2", "Y", "b", 2, { alt: "LOW1" }), row("E3", "Z", "c", 3, { alt: "OWN1" }), row("E4", "W", "d", 4)];
  // 30 dòng: E1 và E4 không ghi đầu phát, E2 dưới mức, E3 ghi đầu phát đạt.
  const r = composeConfigs({ rows, top: rows, need: NEED, makerList: MAKER, RT: RT2, suppliers: SUP, max: 8 });
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["E2", "E1", "E4", "E3"]);
  // Đầu phát dòng nào không ghi thì cấu hình ghép có đầu phát (NCC khác chào, tờ hãng đạt, hoặc tờ hãng).
  for (const c of r.configs) assert.ok(c.alternator?.model);
});

// ten-bdk-dung-may (Khoa 13/12/2026 quyết 2) THAY luật PR 3b N2 (tầng "BĐK của NCC KHÁC của lượt" + askBy) và PR 4 R3 (câu "bậc cao
// hơn"): NCC không có dòng của động cơ không chào được bộ điều khiển cho máy đó; câu chung → tờ hãng + "NCC X có dùng …, chưa rõ cho máy này".
test("ten-bdk-dung-may: NCC khác của lượt không còn là bên chào; NCC có dòng chính động cơ ghi bộ trên dòng thì chào", () => {
  const ctl = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: [
    { model: "DSE4520 MKII", kind: "amf", met: 1, total: 1, step: 45, modules: [], unclear: [] },
    { model: "DSE7320", kind: "amf", met: 1, total: 1, step: 73, modules: [], unclear: [] }], pick: null }]]) };
  const facts = new Map([["controller:DSE4520MKII", [{ supplierId: "dse", n: 1001, line: "x" }]], ["controller:DSE7320", [{ supplierId: "dse", n: 1016, line: "x" }]]]);
  // genmac: DSE7320 trên dòng E9 (chào cho E9), DSE4520 MKII trong câu chung (thu-tu-bdk-ghep: "có dùng" chỉ ghi cho ĐÚNG bộ được chọn).
  const sup = [{ id: "a", controllers: [] }, { id: "genmac", controllers: [{ brand: "Deep Sea", model: "DSE7320", line: "Deep Sea DSE7320", src: [9] }, { brand: "Deep Sea", model: "DSE4520 MKII", line: "We use DSE4520 MKII controllers", src: [3] }] }, { id: "dse", role: "controller_maker" }];
  const e9row = row("E9", "Y", "genmac", 9);
  e9row.u.line = "| E9 | 9 | Deep Sea DSE7320 |";
  const r = composeConfigs({ rows: [row("E1", "X", "a", 1), e9row], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts });
  const e1 = r.configs.find((c) => c.engine.model === "E1");
  assert.deepEqual(e1.controller.src, { kind: "maker", supplierId: "dse", n: 1001 });
  assert.equal(e1.controller.askBy, undefined);
  // Soát #1584 N3: genmac không có dòng E1 (không phải NCC của cấu hình E1) → không hỏi genmac trên cấu hình E1.
  assert.doesNotMatch(e1.composedWhy.controller, /NCC genmac/);
  assert.ok(!e1.gaps.some((x) => /NCC genmac/.test(x)), e1.gaps.join(" | "));
  const e9 = r.configs.find((c) => c.engine.model === "E9");
  assert.equal(e9.controller.src.supplierId, "genmac"); assert.equal(e9.controller.askBy, undefined);
  // Bộ NCC khác (không có dòng E1) chào đúng bộ thấp nhất: trước được chọn kèm askBy, nay tờ hãng.
  const sup2 = [{ id: "a", controllers: [] }, { id: "ip", controllers: [{ brand: "Deep Sea", model: "DSE4520 MKII", line: "DSE4520 MKII", src: [7] }] }, { id: "dse", role: "controller_maker" }];
  const r2 = composeConfigs({ rows: [row("E1", "X", "a", 1), row("E8", "Y", "ip", 8)], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup2, facts });
  const g = r2.configs.find((c) => c.engine.model === "E1");
  assert.deepEqual(g.controller.src, { kind: "maker", supplierId: "dse", n: 1001 });
  assert.equal(g.controller.askBy, undefined);
  // Kết quả cũ đã lưu có askBy: restoreComposed vẫn đặt lại nguyên (không vỡ).
  const old = { ...structuredClone(g), controller: { ...g.controller, src: { kind: "controller", supplierId: "ip", n: 7, line: "DSE4520 MKII" }, askBy: { supplierId: "ip", model: "DSE4520 MKII" } } };
  const res = { configs: [{ composed: true, composedId: g.composedId, engine: g.engine, alternator: g.alternator, suppliers: g.suppliers }] };
  restoreComposed(res, [old]);
  assert.deepEqual(res.configs[0].controller.askBy, { supplierId: "ip", model: "DSE4520 MKII" });
});

test("ten-bdk-dung-may (thay PR 4 R3): hãng do NCC của động cơ ghi trên dòng xếp trước; câu chung của NCC khác chỉ ghi 'có dùng'", () => {
  const ctl = { names: ["RS485"], need: null, byMake: new Map([
    ["Deep Sea", { rows: [{ model: "DSE4520 MKII", kind: "amf", met: 1, total: 1, step: 45, modules: [], unclear: [] },
      { model: "DSE7320", kind: "amf", met: 1, total: 1, step: 73, modules: [], unclear: [] }], pick: null }],
    ["ComAp", { rows: [{ model: "InteliLite 4 AMF20", kind: "amf", met: 1, total: 1, step: 2, modules: [], unclear: [] }], pick: null }]]) };
  const facts = new Map([["controller:DSE4520MKII", [{ supplierId: "dse", n: 1001, line: "x" }]], ["controller:DSE7320", [{ supplierId: "dse", n: 1016, line: "x" }]],
    ["controller:INTELILITE4AMF20", [{ supplierId: "comap", n: 1002, line: "x" }]]]);
  // a (NCC của E1) chào một bộ ComAp không đủ chức năng → hãng ComAp xếp trước; genmac chào DSE7320 (bậc 73 > DSE4520 MKII 45).
  const sup = [{ id: "a", controllers: [{ brand: "ComAp", model: "InteliNano NT", line: "ComAp InteliNano NT", src: [1] }] },
    { id: "genmac", controllers: [{ brand: "Deep Sea", model: "DSE7320", line: "Deep Sea DSE7320", src: [9] }] },
    { id: "dse", role: "controller_maker" }, { id: "comap", role: "controller_maker" }];
  const e1row = row("E1", "X", "a", 1);
  e1row.u.line = "| E1 | 1 | ComAp InteliNano NT |";
  const r = composeConfigs({ rows: [e1row, row("E9", "Y", "genmac", 9)], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts });
  const e1 = r.configs.find((c) => c.engine.model === "E1");
  assert.equal(e1.controller.model, "InteliLite 4 AMF20");
  assert.equal(e1.controller.src.kind, "maker");
  // Câu chung của genmac (DSE7320) không phải bộ được chọn: không ghi. NCC a chào InteliNano NT cho máy này: ghi kèm lý do không chọn.
  assert.doesNotMatch(e1.composedWhy.controller, /có dùng/);
  assert.match(e1.composedWhy.controller, /NCC a chào InteliNano NT cho máy này \(không chọn: không có datasheet hãng để chấm\)$/);
  assert.ok(e1.gaps.some((x) => x === "Bộ điều khiển: NCC a chào InteliNano NT cho máy này (không chọn: không có datasheet hãng để chấm); code chọn InteliLite 4 AMF20."));
  assert.doesNotMatch(e1.composedWhy.controller, /bậc cao hơn/);
});

test("PR 3b N3: makerAltFix cờ bật — (a) đầu phát tờ hãng agent chọn → đầu phát dòng ghi; (b) dòng không ghi → trống; (c) dưới mức → sheetBelow; (d) byCode cũ → khôi phục `was` (N4: tên như dòng ghi)", () => {
  const reqs = altReqsOf([{ item: "Đầu phát", requirement: "Công suất đầu phát liên tục 80 kVA tại 400V" }, { item: "Tần số", requirement: "50Hz" }]);
  const PW = [{ item: "Công suất đầu phát", requirement: "≥ 80 kVA", code: "alt_power", part: "alternator", level: "core" }];
  const CAP = { value: 80, unit: "kVA" }, need = altNeedOf(reqs, { cap: CAP });
  assert.equal(need.kva, 80); assert.equal(need.hz, 50);
  const built = { engines: [], alternators: [{ key: "LOW1", model: "LOW1", make: "M" }, { key: "OWN1", model: "OWN1", make: "M" }] };
  const rowsBy = { 1: { line: "| E1 | OWN1 |", other: "OWN1" }, 2: { line: "| E2 |" }, 3: { line: "| E3 | LOW1 |", other: "LOW1" }, 4: { line: "| E4 | LOW 1 |", other: "LOW 1" } };
  const eng = (n) => ({ model: `E${n}`, src: { kind: "catalog", supplierId: "a", n, line: rowsBy[n].line } });
  const mk = { model: "ECP32 2L4 C", make: "Mecc Alte", src: { kind: "maker", supplierId: "mecc-alte", n: 1009 } };
  const altCheck = { item: "Đầu phát", requirement: "x", status: "met", part: "alternator" };
  const result = { requirements: reqs, configs: [
    { rank: 1, engine: eng(1), alternator: structuredClone(mk), checks: [structuredClone(altCheck)] },
    { rank: 2, engine: eng(2), alternator: structuredClone(mk), checks: [structuredClone(altCheck)] },
    { rank: 3, engine: eng(3), alternator: { model: "LOW1", src: eng(3).src }, checks: [] },
    { rank: 4, engine: eng(4), alternator: { model: "ECP32 2L4 C", fromMaker: true, byCode: true, was: { model: "LOW-1", src: eng(4).src } }, checks: [] }] };
  const problems = [];
  withFlag(true, () => makerAltFix(result, { RT: RT2, built, rowOf: (src) => rowsBy[src?.n] || null, cap: CAP, problems }));
  const [a, b, c, d] = result.configs;
  assert.equal(a.alternator.model, "OWN1"); assert.ok(!a.alternator.fromMaker); assert.deepEqual(a.checks, []);
  assert.ok(problems.some((p) => /^#1 đầu phát ECP32 2L4 C \(datasheet hãng\): đầu phát theo tờ hãng chỉ ở cấu hình ghép, .* \(OWN1\)$/.test(p)));
  assert.equal(b.alternator, null);
  assert.ok(problems.some((p) => /^#2 .*\(dòng không ghi\)$/.test(p)));
  assert.equal(c.alternator.model, "LOW1"); assert.equal(c.alternator.sheetBelow.max, 50); assert.equal(c.alternator.sheetBelow.kva, 80);
  altSheetChecks(c, PW);
  assert.equal(c.checks.find((x) => x.altSheet)?.status, "not_met");
  // (d) + N4: khôi phục `was` "LOW-1" → chữ dòng ghi "LOW 1"; vẫn dưới mức.
  assert.equal(d.alternator.model, "LOW 1"); assert.ok(!d.alternator.fromMaker); assert.equal(d.alternator.sheetBelow?.max, 50);
  assert.equal(result.makerAlt.used, 0);
  // Chạy lại: y nguyên (problems chỉ là chẩn đoán từng lần).
  const once = JSON.stringify(result.configs);
  withFlag(true, () => makerAltFix(result, { RT: RT2, built, rowOf: (src) => rowsBy[src?.n] || null, cap: CAP, problems: [] }));
  for (const x of result.configs) altSheetChecks(x, PW);
  altSheetRestore(c); altSheetChecks(c, PW);
  assert.equal(JSON.stringify(result.configs.map((x) => x.alternator)), JSON.stringify(JSON.parse(once).map((x) => x.alternator)));
  assert.equal(rowSpell(["| G | TAL A42 E | x |"], "TAL-A42-E"), "TAL A42 E");
  assert.equal(rowSpell(["| G | TAL A44 |"], "TAL-A42-E"), null);
});
