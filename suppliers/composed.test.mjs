// Cấu hình ghép dựng ở prep (goi-y-8-cau-hinh PR 1, Khoa duyệt 08/12/2026; cờ GENBID_COMPOSED, mặc định tắt).
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { composeConfigs, composedCount, composedMd, restoreComposed, composedOn, check, rankConfigs } from "./config-bot.mjs";
import { runsOf, readBundle, tmpDir } from "./fixtures/runs/regress.mjs";

const row = (key, make, sid, n, { ruled = [], score = 100, alt = null } = {}) => ({ e: { key, model: key, make }, u: { supplierId: sid, n, line: `| ${key} | ${n} |` }, a: alt ? { model: alt } : null, ruled, score });
const MAKER = [{ model: "ECP32 2L4 C", make: "Mecc Alte", supplierId: "mecc-alte", n: 1009, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];
const NEED = { kva: 80, hz: 50, volts: [400] };
const CTL = { names: ["RS485"], need: null, byMake: new Map([["Deep Sea", { rows: [{ model: "DSE7320 MKII", met: 1, total: 1, step: 73, modules: [], unclear: [] }, { model: "DSE4520", met: 0, total: 1, step: 45, modules: [], unclear: ["RS485"] }], pick: null }]]) };
const SUP = [{ id: "a", controllers: [{ model: "DSE7320 MKII", line: "Deep Sea DSE7320 MKII", src: [3001] }] }, { id: "b", controllers: [] }, { id: "dse", role: "controller_maker" }];

test("cờ GENBID_COMPOSED mặc định tắt", () => {
  const was = process.env.GENBID_COMPOSED;
  delete process.env.GENBID_COMPOSED; assert.equal(composedOn(), false);
  process.env.GENBID_COMPOSED = "1"; assert.equal(composedOn(), true);
  if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was;
});

test("số cấu hình ghép (câu 7): ≥ 8 động cơ NCC trọn bộ → 2, thiếu thì bù tới 8, ít nhất 2", () => {
  const fit = () => ({ state: "unknown" });
  const top = (n) => Array.from({ length: n }, (_, i) => row(`E${i}`, "X", "a", 1, { alt: "A1" }));
  assert.deepEqual(composedCount(top(9), fit), { whole: 9, count: 2 });
  assert.deepEqual(composedCount(top(3), fit), { whole: 3, count: 5 });
  assert.deepEqual(composedCount(top(7), fit), { whole: 7, count: 2 });
  assert.deepEqual(composedCount([], fit), { whole: 0, count: 8 });
  // A row ruled out, with no alternator, or whose alternator the maker's sheet proves below does not count.
  assert.equal(composedCount([row("E1", "X", "a", 1, { alt: "A", ruled: ["band"] }), row("E2", "X", "a", 1), row("E3", "X", "a", 1, { alt: "LOW" })], (m) => ({ state: m === "LOW" ? "below" : "unknown" })).whole, 0);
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
    assert.ok(c.suppliers.length >= 1 && c.suppliers.length <= 3);
    assert.ok(c.gaps.some((g) => /chưa NCC nào chào trọn bộ/.test(g)));
  }
  // Supplier a (row of QSB5) offers DSE7320 MKII → offered; b's engines → the maker's sheet.
  assert.deepEqual(r.configs[0].controller.src, { kind: "controller", supplierId: "a", n: 3001, line: "Deep Sea DSE7320 MKII" });
  assert.equal(r.configs[0].suppliers[0].supplierId, "a");
  assert.deepEqual(r.configs[1].controller.src, { kind: "maker", supplierId: "dse", n: 1016 });
  // DSE4520 meets 0 / 1: never chosen.
  assert.ok(!r.configs.some((c) => /4520/.test(c.controller?.model || "")));
  const md = composedMd(r);
  assert.match(md, /## Cấu hình ghép \(code dựng, chưa NCC nào chào trọn bộ\) — 4 cấu hình/);
  assert.ok(!md.includes("composedWhy"));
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
