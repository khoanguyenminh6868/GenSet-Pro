// node --test suppliers/so-hang-con-thieu.test.mjs — so-hang-con-thieu (điều phối 15/12/2026, luật Khoa "có số của chính hãng thì in đậm,
// không có mới ghi 'Không có thông tin chính thức từ hãng'"): số tờ hãng mà modelFacts không mang (tốc độ / nước làm mát: ROW_ONLY của
// Gợi ý; công suất cơ: RATED_KEYS) vào bản chuẩn với cờ hãng và `ext`; Gợi ý cấu hình (std-engine.mjs noExt) thấy y như trước.
// Ca Khoa hỏi 15/12: Perkins 1103A-33TG1 (n1032 "Datasheet: 1103A-33TG1", n5001 catalog perkins-power-selector trang 16 / 21).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { modelFacts, stdOtherChecks } from "./config-bot.mjs";
import { standardOf, makerExtUses, makerPowerItems } from "./spec-standard.mjs";
import { indexOf, otherOf, noExt } from "./std-engine.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["spec-std.js", "to-may.js"]) await import(pathToFileURL(path.join(HERE, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, S = globalThis.GenbidSpecStd, TM = globalThis.GenbidToMay;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const flat = (s) => String(s).normalize("NFKC").replace(/\s+/g, " ");
const PERKINS = load("perkins");
const DOCS = standardOf([PERKINS]);
const docOf = (key) => DOCS.find((d) => d.id === `engine:${key}`);
const mk = (d, fid) => (d.fields[fid] || []).filter((it) => it.maker && (it.ids || []).includes("perkins"));

// PR #1696 thêm tờ perkins.com n1070 (bản tin 1103A-33G / 33TG1 / 33TG2): "| Total coolant capacity, litres (US gal) | 10.2 (2.7)" và
// "| Net engine prime / standby power, kW, 1500 / 1800 rpm | 41 / 46 / 49 / 54 kW / <rpm>" — giữ nhãn ĐÚNG NGUỒN của từng tờ (soát #1696
// lần 2, C2): "kW" (net, theo rpm) cạnh "kWm" (theo Hz) của catalog n5001; không gộp. Nước làm mát: "10.2 (2.7)" đọc ra 10.2 L theo nhãn
// "litres (US gal)" (us-gal-tier4i, Khoa chốt 15/12/2026) → một mục với "10.2 litres" của n1032.
test("1103A-33TG1: nước làm mát 10.2 litres (n1032) = 10.2 (2.7) (n1070) một mục, tốc độ 1500 / 1800 rpm (n1032), công suất cơ 41 / 46 kWm 50 Hz, 49 / 54 kWm 60 Hz (n5001) và 41 / 46 kW 1500 rpm, 49 / 54 kW 1800 rpm net (n1070) — cờ hãng", () => {
  const d = docOf("1103A33TG1");
  assert.ok(d.makers.includes("perkins"));
  for (const k of ["coolant", "speed", "engPower"]) assert.ok(d.makerKeys.includes(k), `makerKeys thiếu ${k}`);
  const c = mk(d, "coolant_capacity");
  // so-hang-tiep D: spec-norm đọc "10.2 litres" ra 10.2 L (raw giữ nguyên văn). Tờ perkins.com n1070 (PR #1696) "10.2 (2.7)" dưới nhãn
  // "litres (US gal)" → 10.2 L theo đơn vị nhãn (us-gal-tier4i, Khoa chốt 15/12/2026): cùng số với n1032 nên MỘT mục (src / raw của mục đầu).
  assert.deepEqual(c.map((it) => [it.value, it.unit ?? null, it.raw, it.src.n]).sort((a, b) => a[3] - b[3]), [[10.2, "L", "10.2 litres", 1032]]);
  assert.deepEqual(mk(d, "speed").map((it) => [it.value, it.unit, it.raw]), [[1500, "rpm", "1500 rev/min"], [1800, "rpm", "1800 rev/min"]]);
  const p = mk(d, "power_kwm").map((it) => [it.value.rating, it.value.kwm, it.unit, it.cond.hz || null, it.cond.rpm || null, it.cond.output || null, it.src.n]).sort((a, b) => a[6] - b[6] || a[1] - b[1]);
  assert.deepEqual(p, [["prime", 41, "kW", null, 1500, "net", 1070], ["standby", 46, "kW", null, 1500, "net", 1070], ["prime", 49, "kW", null, 1800, "net", 1070], ["standby", 54, "kW", null, 1800, "net", 1070],
    ["prime", 41, "kWm", 50, null, null, 5001], ["standby", 46, "kWm", 50, null, null, 5001], ["prime", 49, "kWm", 60, null, null, 5001], ["standby", 54, "kWm", 60, null, null, 5001]]);
  // Không quy đổi / không lấy kWe, kVA của tổ máy (36 / 45 / 40 / 50; 43 / 53 / 47 / 59).
  assert.ok(!(d.fields.power_kwm || []).some((it) => (it.ids || []).includes("perkins") && [36, 45, 40, 50, 43, 53, 47, 59].includes(it.value.kwm)));
  // Chữ nguồn: raw có nguyên văn trong tệp nguồn.
  for (const it of [...c, ...mk(d, "speed"), ...mk(d, "power_kwm")]) assert.ok(flat(fs.readFileSync(path.join(HERE, "sources", "perkins", `${it.src.n}.md`), "utf8")).includes(flat(it.raw)), it.raw);
});

test("1103A-33TG1 trên màn: công suất / tốc độ / nước làm mát có số hãng (không rơi vào 'Không có thông tin chính thức từ hãng')", () => {
  const d = docOf("1103A33TG1"), ids = new Set(d.makers);
  // Nhóm bản chuẩn (power, speed): phần hãng của makerSplit ra số in đậm, đúng như catEngSplit của màn.
  for (const name of ["power", "speed"]) {
    const g = S.GROUPS[name], sp = S.makerSplit(d.fields, g.fields, ids), mg = S.groupOf(name, sp.mk, String, null, { part: true });
    assert.ok(mg && mg.values.length, `${name}: không có số hãng`);
    if (name === "power") {
      const labels = mg.values.map((v) => v.label).sort();
      assert.deepEqual(labels, ["41 kW", "41 kWm", "46 kW", "46 kWm", "49 kW", "49 kWm", "54 kW", "54 kWm"]);
      const conds = mg.values.flatMap((v) => v.conds.map((c) => c.label)).sort();
      assert.deepEqual(conds, ["dự phòng (standby), 1500 rpm, công suất net", "dự phòng (standby), 1800 rpm, công suất net", "dự phòng (standby), 50 Hz", "dự phòng (standby), 60 Hz",
        "liên tục (prime), 1500 rpm, công suất net", "liên tục (prime), 1800 rpm, công suất net", "liên tục (prime), 50 Hz", "liên tục (prime), 60 Hz"]);
    }
  }
  // Nhóm đường cũ (nước làm mát): dòng "tờ hãng có ghi" hiện số của tờ (partSheetVals).
  const vs = TM.partSheetVals(d, "coolant", ids, { makerName: () => "Perkins Engines" });
  assert.ok(vs && vs.some((v) => v.label.includes("10,2 L") && v.note.includes("số của hãng")), JSON.stringify(vs));
});

// Bộ đọc riêng (không gọi makerExtUses / makerPowerItems) cho mọi tờ Perkins: "Datasheet: <một model>" không dòng tiêu đề, dòng
// "| Total coolant capacity | <số> litres" một ô; bảng catalog perkins-power-selector "Prime kWm | Standby kWm" (tiêu đề "(50Hz)" /
// "(60Hz)"). Mỗi số như thế phải có mục cờ hãng cùng số trong doc của model, và khoá trong makerKeys.
test("mọi động cơ Perkins: số hãng của tờ / catalog kWm có trong bản chuẩn với cờ hãng (khoá màn không nói 'Không có thông tin chính thức')", () => {
  const keys = new Set(DOCS.filter((d) => d.part === "engine").map((d) => d.key));
  let nCool = 0, nPow = 0;
  for (const t of PERKINS.specTables) {
    const title = String(t.title || "");
    if (/^Datasheet: /.test(title) && !(t.header || []).length && !/\S\/\S/.test(title.replace(/^Datasheet:\s*/, "").split(/\s+[—–-]\s+/)[0])) {
      const codes = title.replace(/^Datasheet:\s*/, "").split(/\s+/).map((w) => C.keyOf(w)).filter((k) => keys.has(k));
      if (codes.length !== 1) continue;
      for (const line of t.rows) {
        const m = line.match(/^\|\s*Total coolant capacity\s*\|\s*(\d+(?:\.\d+)?)\s*litres\s*$/);
        if (!m) continue;
        nCool++;
        const d = docOf(codes[0]);
        assert.ok(mk(d, "coolant_capacity").some((it) => it.value === Number(m[1]) && it.unit === "L"), `${codes[0]}: thiếu nước làm mát ${m[1]}`);
        assert.ok(d.makerKeys.includes("coolant"));
      }
    }
    const hz = title.match(/^Catalog perkins-power-selector .*\((50|60)Hz\)$/);
    const head = C.cellsOf((t.header || [])[0] || "");
    if (!hz || (t.header || []).length !== 1) continue;
    for (const line of t.rows) {
      const c = C.cellsOf(line), k = C.keyOf(c[0]);
      if (!keys.has(k)) continue;
      head.forEach((h, j) => {
        const r = h.match(/^(Prime|Standby|ESP) kWm$/);
        if (!r || !/^\d+(\.\d+)?$/.test(c[j] || "")) return;
        nPow++;
        const rating = r[1] === "Prime" ? "prime" : "standby", d = docOf(k);
        assert.ok(mk(d, "power_kwm").some((it) => it.value.kwm === Number(c[j]) && it.value.rating === rating && it.unit === "kWm" && it.cond.hz === Number(hz[1])), `${c[0]} ${h} ${c[j]} (${hz[1]} Hz): thiếu`);
        assert.ok(d.makerKeys.includes("engPower"));
      });
    }
  }
  // 15/12/2026: 7 tờ ghi "Total coolant capacity | <số> litres" một ô, 418 ô kWm (PR #1696 thêm tờ thì số tăng).
  assert.ok(nCool >= 7 && nPow >= 418, `${nCool} / ${nPow}`);
});

test("Gợi ý cấu hình: bỏ `ext` (noExt) ra đúng bản chuẩn khi không có các số này — 1103A-33TG1 không còn mục nào của Perkins ở ba trường", () => {
  const idx = indexOf(DOCS.filter((d) => d.part === "engine")), o = otherOf(idx).get("1103A33TG1") || {};
  for (const f of ["coolant_capacity", "speed", "power_kwm"]) assert.ok(!(o[f] || []).some((it) => it.ids.includes("perkins")), f);
  const list = [{ value: 1, ids: ["a"], suppliers: 1 }, { value: 2, ids: ["a", "p"], suppliers: 2, ext: ["p"] }, { value: 3, ids: ["p"], suppliers: 1, ext: ["p"] }];
  assert.deepEqual(noExt(list), [{ value: 1, ids: ["a"], suppliers: 1 }, { value: 2, ids: ["a"], suppliers: 1 }]);
  const same = [{ value: 1, ids: ["a"] }];
  assert.equal(noExt(same), same);
});

// ---------- Luật chặt của hai bộ đọc (dữ liệu thử) ----------
const engine = (model, make = "Acme", uses = []) => ({ key: C.keyOf(model), model, make, uses });
const maker = (tables) => ({ id: "acme", role: "engine_maker", names: { en: "Acme" }, specTables: tables });
const sheet = (title, rows, n = 1001) => ({ n, title, header: [], rows });

test("makerExtUses: dung tích một ô / lít | gal → ô lít; bỏ tờ họ model ('/'), nhãn không phải dung tích, hai ô dung tích; tốc độ hai ô khác nhau", () => {
  const T = sheet("Datasheet: AX33-TG1", ["| Cylinders | 3", "| Engine Speed | 1500 rev/min | 1800 rev/min", "| Total coolant capacity | 61 litres | 16.1 US gal", "| Ambient coolant clearance | 41˚C", "| Coolant capacity | 12 | 14"]);
  const F = sheet("Datasheet: AX40-TAG1A/2A", ["| Cylinders | 4", "| Total coolant capacity | 143 litres"], 1002);
  const s = maker([T, F]), byId = new Map([[s.id, s]]), cat = { engines: [engine("AX33-TG1"), engine("AX40-TAG1A")], alternators: [] };
  const facts = modelFacts(cat, [s], { stdKeys: true });
  const u1 = makerExtUses(facts.get(`engine:${C.keyOf("AX33-TG1")}`), byId, [], C.keyOf("AX33-TG1"));
  assert.deepEqual(u1.map((u) => [u.specs[0].key, u.specs[0].value]), [["speed", "1500 rev/min"], ["speed", "1800 rev/min"], ["coolant", "61 litres"]]);
  assert.deepEqual(makerExtUses(facts.get(`engine:${C.keyOf("AX40-TAG1A")}`), byId, [], C.keyOf("AX40-TAG1A")), [], "tờ họ model: không đọc");
  assert.deepEqual(makerExtUses(facts.get(`engine:${C.keyOf("AX33-TG1")}`), new Map([["acme", { ...s, role: "genset_oem" }]]), [], C.keyOf("AX33-TG1")), [], "không phải hãng động cơ");
});

test("makerPowerItems: dòng tờ 'Net … kWm, 60 Hz / 1800 rpm' (mức, Hz, rpm, net); bảng một dòng tiêu đề Prime / Standby kWm (COP bỏ); Gross / Net kW theo cột mức của hàng", () => {
  const vp = sheet("Datasheet: TX1344GE — Acme bulletin", ["| Net engine prime power kWm, 60 Hz / 1800 rpm | 344 kWm / 1800 rpm"]);
  const s = maker([vp]), byId = new Map([[s.id, s]]), e = engine("TX1344GE");
  const facts = modelFacts({ engines: [e], alternators: [] }, [s], { stdKeys: true }).get(`engine:${e.key}`);
  assert.deepEqual(makerPowerItems(e, facts, byId, []).map((x) => [x.r.value, x.r.unit, x.r.cond, x.r.raw]), [[344, "kWm", { rating: "prime", rpm: 1800, hz: 60, output: "net" }, "344 kWm / 1800 rpm"]]);
  const sel = { supplierId: "acme", n: 5001, table: 1, row: 0, title: "Catalog acme — trang 9 — Less regulated (50Hz)", header: ["| Engine model | COP kWm | Prime kWm | Standby kWm | COP kWe | Prime kWe"], line: "| AX33-TG1 | 30 | 41 | 46 | 27 | 36" };
  const eps = { supplierId: "acme", n: 1001, table: 2, row: 0, title: "AX33-TG1 Electric Power Engines (1500 rpm và 1800 rpm)", header: ["| Model | Speed rpm | Type of operation | Gross kW (hp) | Net kW (hp) | kVA | kWe"], line: "| AX33-TG1 | 1800 | Standby | 407 (546) | 381 (511) | 438 | 350" };
  const e2 = engine("AX33-TG1", "Acme", [sel, eps]);
  const got = makerPowerItems(e2, [], new Map([["acme", maker([])]]), []).map((x) => [x.r.value, x.r.unit, x.r.cond]);
  assert.deepEqual(got, [[41, "kWm", { rating: "prime", hz: 50 }], [46, "kWm", { rating: "standby", hz: 50 }], [407, "kW", { rating: "standby", rpm: 1800, output: "gross" }], [381, "kW", { rating: "standby", rpm: 1800, output: "net" }]]);
  // Bảng nhiều dòng tiêu đề (Baudouin series) không đọc; NCC không phải hãng của model không đọc.
  assert.deepEqual(makerPowerItems(engine("AX33-TG1", "Acme", [{ ...sel, header: ["| Model | Gross Engine Output", "| ESP kWm | PRP kWm"] }]), [], new Map([["acme", maker([])]]), []), []);
  assert.deepEqual(makerPowerItems(engine("AX33-TG1", "Other", [sel]), [], new Map([["acme", maker([])]]), []), []);
});

test("makerPowerItems: brochure — mã trên dòng phải đúng mã ('4M06GT20/5a' ≠ '4M06GT20/5'), đơn vị theo dòng tiêu đề, Hz / rpm chỉ khi có chữ", () => {
  const head = ["50HZ UNREGULATED ESP/PRP ENGINES", "Diesel Engine ESP PRP ESP PRP RPM", "Models kWm kWe kVA kWe kVA"];
  const r = (model, kW, key = "engStandby") => ({ brochure: true, maker: true, supplierId: "acme", n: 7001, key, kW, rpm: 1500, hz: 50, label: "Gross engine output ESP kWm (1500 rpm, 50 Hz)", line: `${model}   ${kW}   90   88   110   80   100   1500`, lines: [...head, `${model}   ${kW}   90   88   110   80   100   1500`] });
  const byId = new Map([["acme", maker([])]]);
  const ok = makerPowerItems(engine("4M10G6D0/S"), [], byId, [r("4M10G6D0/S", 100)]);
  assert.deepEqual(ok.map((x) => [x.r.value, x.r.unit, x.r.cond]), [[100, "kWm", { rating: "standby", rpm: 1500, hz: 50, output: "gross" }]]);
  assert.deepEqual(makerPowerItems(engine("4M06GT20/5"), [], byId, [r("4M06GT20/5a", 20)]), []);
  const kwBoth = { ...r("4M10G6D0/S", 100), lines: [...head, "Models kW kWm", "4M10G6D0/S   100"] };
  assert.deepEqual(makerPowerItems(engine("4M10G6D0/S"), [], byId, [kwBoth]), [], "dòng tiêu đề lẫn kW và kWm: không biết đơn vị");
});

test("tờ mới (dạng PR #1696, 'Datasheet: <mã> — Perkins'): tự nhận nước làm mát / công suất net; cùng số ở bảng 'Electric Power Engines' không nạp trùng", () => {
  // Tờ được nhận khi modelFacts có fact `sheet` của tờ (ở đây dung tích, nạp khí — như mọi tờ Perkins thật).
  const ds = sheet("Datasheet: AX1506-E88TAG1 — Acme", ["AX1506-E88TAG1", "| Cylinders | 6 vertical in-line", "| Displacement, litres (in3) | 8.8 (537)", "| Aspiration | Turbocharged aftercooled", "| Total coolant capacity, litres (US gal) | 30 (7.9)", "| Net engine prime power, kW, 1500 rpm | 180 kW / 1500 rpm"], 1003);
  const ep = { n: 1003, title: "AX1506-E88TAG1 Electric Power Engines (1500 rpm)", header: ["| Model | Speed rpm | Type of operation | Gross kW (hp) | Net kW (hp) | kVA | kWe"], rows: ["| AX1506-E88TAG1 | 1500 | Prime | 192 (257) | 180 (241) | 207 | 166"] };
  const s = { ...maker([ep, ds]), names: { en: "Acme Engines" } };
  const docs = standardOf([s]), d = docs.find((x) => x.id === `engine:${C.keyOf("AX1506-E88TAG1")}`);
  assert.ok(d, "model có trong danh mục");
  assert.deepEqual((d.fields.coolant_capacity || []).filter((it) => it.maker).map((it) => it.raw), ["30 (7.9)"]);
  const p = (d.fields.power_kwm || []).filter((it) => it.maker).map((it) => [it.value.kwm, it.unit, it.cond.output || null, it.cond.rpm || null]).sort((a, b) => a[0] - b[0]);
  assert.deepEqual(p, [[180, "kW", "net", 1500], [192, "kW", "gross", 1500]], "180 net prime 1500 rpm: MỘT mục dù hai bảng cùng ghi");
});

// ---------- Hai sửa nhỏ từ soát #1710 ("nguồn sao ghi vậy") ----------
test("Perkins 403D-15G: cột 'Gross bhp' (n1027) → mục mã lực unit bhp, màn in 'bhp' không in 'HP'; cột Gross / Net kWm theo 'Prime Power'", () => {
  const d = docOf("403D15G");
  const hp = (d.fields.power_hp || []).filter((it) => it.src?.n === 1027);
  assert.ok(hp.length >= 4 && hp.every((it) => it.unit === "bhp"), JSON.stringify(hp.map((it) => it.unit)));
  const pg = S.groupOf("power", { power_hp: hp }, String, null, { part: true });
  assert.deepEqual(pg.values.map((v) => v.label).sort(), ["16,4 bhp", "18,1 bhp", "19,7 bhp", "21,7 bhp"]);
  assert.ok(!pg.values.some((v) => /HP/.test(v.label)));
  const kwm = mk(d, "power_kwm").filter((it) => it.src?.n === 1027).map((it) => [it.value.kwm, it.value.rating, it.value.rpm, it.cond.output, it.unit]);
  assert.deepEqual(kwm.sort((a, b) => a[0] - b[0]), [[12, "prime", 1500, "net", "kWm"], [12.2, "prime", 1500, "gross", "kWm"], [13.3, "standby", 1500, "net", "kWm"], [13.5, "standby", 1500, "gross", "kWm"],
    [14.4, "prime", 1800, "net", "kWm"], [14.7, "prime", 1800, "gross", "kWm"], [15.9, "standby", 1800, "net", "kWm"], [16.2, "standby", 1800, "gross", "kWm"]]);
});

test("Gợi ý: ghi chú số NCC khác in đơn vị công suất của mục (kW / kWm), không in cứng 'kWm'; trạng thái không đổi", () => {
  const other = { X1: { power_kwm: [{ value: { rating: "prime", rpm: 1500, kwm: 41 }, unit: "kW", ids: ["a"] }, { value: { rating: "prime", rpm: 1500, kwm: 42 }, unit: "kWm", ids: ["b"] }] } };
  const c = stdOtherChecks({ engine: { model: "X1" }, suppliers: [{ supplierId: "z" }], checks: [{ item: "Công suất động cơ", part: "engine", status: "unclear", requirement: "≥ 40 kW" }] }, [{ code: "engine_power", item: "Công suất động cơ", requirement: "≥ 40 kW", part: "engine" }], other).checks[0];
  assert.match(c.note, /41 kW ở 1500 v\/p \(prime\) \(a\); 42 kWm ở 1500 v\/p \(prime\) \(b\)/);
  assert.equal(c.status, "unclear");
});
