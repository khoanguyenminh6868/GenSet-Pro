// ncc-0-model-tiep (điều phối 13/12/2026, Khoa duyệt; nghiem-thu/ncc-0-model-tiep.md + .tsv nhánh dieu-phoi): tổ máy của
// tờ / bảng không ghi mã động cơ (GENSET_SHEETS + hai bố cục dòng mới của GENSET_TABLES: stemac, mtu-rolls-royce), đọc
// trong gensetsOf (không phải fromSupplier: không bản ghi động cơ / đầu phát, config-bot không đọc `gensets`).
// Dữ liệu thật trong suppliers/cn + tệp nguồn suppliers/sources (không dữ liệu giả).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split(/\r?\n/);
const sets = (id) => { const notes = []; return { g: CAT.gensetsOf(sup(id), notes), notes }; };
const IDS = ["haut-power", "dianbida", "kaichen-genset-jiangsu", "grupel", "sevenpower-chengdu", "liyu-power", "stemac", "mtu-rolls-royce"];
const COUNT = { "haut-power": 67, dianbida: 51, "kaichen-genset-jiangsu": 6, grupel: 4, "sevenpower-chengdu": 1, "liyu-power": 38, stemac: 7, "mtu-rolls-royce": 113 };
const lines = (t) => [...(t.header || []), ...(t.rows || [])];
// a figure as the table writes it: "62.5", "3,8" (grupel decimal comma), "16(kw)", "27 kW"
const written = (v, text, comma) => { const w = String(v), c = comma ? w.replace(".", ",") : w; return new RegExp(`(^|[^\\d.,])(${w.replace(".", "\\.")}|${c.replace(".", "\\.")})(?![\\d]|[.,]\\d)`).test(text); };

test("số tổ máy mỗi NCC, không note nào ngoài các ca biết trước", () => {
  for (const id of IDS) {
    const { g, notes } = sets(id);
    assert.equal(g.length, COUNT[id], id);
    for (const o of g) { assert.equal(o.kind, "genset"); assert.equal(o.supplierId, id); }
    const why = notes.map((x) => x.reason);
    if (id === "kaichen-genset-jiangsu") assert.deepEqual(why, Array(4).fill("công suất rated không đọc được: để trống"));
    else if (id === "grupel") assert.deepEqual(why, ["prime lớn hơn standby: để trống cả hai"]);
    else assert.deepEqual(why, [], id);
  }
});

test("mọi tên tổ máy có trong bảng hoặc trên một dòng thân của tệp nguồn; mọi số công suất là chữ của chính bảng", () => {
  for (const id of IDS) {
    const s = sup(id);
    for (const o of sets(id).g) {
      const t = s.specTables[o.table], text = lines(t).join("\n");
      assert.equal(t.n, o.n);
      const inTable = text.includes(o.model);
      // tên chỉ ở tiêu đề trang (dianbida, kaichen, grupel): phải có trên một dòng KHÁC dòng tiêu đề (dòng 4) của tệp nguồn
      const body = src(id, o.n).filter((l, i) => i > 4 && !/^URL:/.test(l));
      assert.ok(inTable || body.some((l) => l.includes(o.model)), `${id} n${o.n} ${o.model}`);
      for (const [lv, p] of Object.entries(o.power || {})) for (const v of [p.kW, p.kVA].filter((x) => x != null)) assert.ok(written(v, text, id === "grupel"), `${id} n${o.n} ${o.model} ${lv} ${v}`);
    }
  }
});

test("dianbida: chỉ cặp 额定 / 备用 đầu (phần 柴油发电机组 của tệp nguồn), không cặp của 柴油机", () => {
  const { g } = sets("dianbida");
  for (const o of g) {
    const f = src("dianbida", o.n), a = f.indexOf("柴油发电机组 - 基本参数"), b = f.indexOf("控制器 - 基本参数");
    assert.ok(a > 0 && b > a, `n${o.n}`);
    const part = f.slice(a, b);
    assert.ok(part.includes(`型号：${o.model}`), `n${o.n} ${o.model}`);
    assert.ok(part.includes(`额定功率：${o.power.rated.kW}(kw)`), `n${o.n} rated`);
    assert.ok(part.includes(`备用功率：${o.power.standby.kW}(kw)`), `n${o.n} standby`);
  }
  const n101 = g.find((o) => o.n === 101);
  assert.deepEqual(n101.power, { rated: { kW: 16 }, standby: { kW: 18 } }); // không phải 23 / 25 (động cơ YCD4V12D-35)
});

test("kaichen: tên = '产品型号：' của tệp nguồn; ô '5.0/6.3' dưới nhãn KW không thành mức", () => {
  for (const o of sets("kaichen-genset-jiangsu").g) {
    assert.ok(src("kaichen-genset-jiangsu", o.n).some((l) => l.replace(/\s/g, "") === `产品型号：${o.model}`), o.model);
    assert.equal(o.freq, 50);
  }
  const g = sets("kaichen-genset-jiangsu").g;
  assert.deepEqual(g.find((o) => o.n === 101).power, { rated: { kW: 3 } });
  assert.equal(g.find((o) => o.n === 102).power, null);
});

test("haut: phần tổ máy dừng ở 'Engine Item No.' (n2002); 'Rated frequency 50/60' không cho tần số", () => {
  const g = sets("haut-power").g, o = g.find((x) => x.n === 2002);
  assert.equal(o.model, "HT-400");
  assert.deepEqual(o.power, { prime: { kW: 400, kVA: 500 } }); // không phải 460 kW của "| Prime Power (KW) | 460" động cơ
  assert.ok(g.every((x) => x.freq === null));
});

test("grupel GR12000: prime 15 kVA > standby 13,8 kVA → để trống cả hai; trang không tên tổ máy không ra", () => {
  const g = sets("grupel").g;
  assert.deepEqual(g.map((o) => o.model), ["GR3000", "GR6500", "GR2500", "GR12000"]);
  assert.equal(g[3].power, null);
  assert.deepEqual(g[0].power, { standby: { kVA: 3.8, kW: 3 }, prime: { kVA: 3.5, kW: 2.8 } });
});

test("stemac: NA không cho số, COP là rated; mtu: mức theo ô mức của dòng", () => {
  const st = sets("stemac").g;
  assert.deepEqual(st.find((o) => o.model === "STG1068W").power, { rated: { kVA: 1068, kW: 854 } });
  assert.deepEqual(st.find((o) => o.model === "STG80W").power, { standby: { kVA: 80, kW: 64 }, prime: { kVA: 71, kW: 57 }, rated: { kVA: 60, kW: 48 } });
  const mt = sets("mtu-rolls-royce").g.filter((o) => o.model === "3R0096 DS30");
  assert.deepEqual(mt.map((o) => o.power), [{ prime: { kW: 27 } }, { standby: { kW: 30 } }]);
  const dc = sets("mtu-rolls-royce").g.filter((o) => o.model === "12V4000 DS1500");
  assert.ok(dc.some((o) => o.power?.rated?.kW === 1400) && dc.some((o) => o.power?.standby?.kW === 1500));
});

test("liyu: một tổ máy mỗi cột, tần số của cột, rated kW", () => {
  const g = sets("liyu-power").g;
  assert.equal(g.filter((o) => o.freq === 50).length, 31);
  assert.equal(g.filter((o) => o.freq === 60).length, 7);
  assert.deepEqual(g.find((o) => o.model === "LY2616FF-T").power, { rated: { kW: 3700 } });
});

test("không bản ghi động cơ / đầu phát nào mang tên các tổ máy này; tab Tổ máy: không khoá '@-', không tách", () => {
  const cat = CAT.build(IDS.map(sup));
  const names = new Set(cat.gensets.map((e) => e.key));
  for (const list of [cat.engines, cat.alternators]) for (const e of list) for (const u of e.uses) assert.ok(!u.genset || !names.has(`${u.supplierId}|${CAT.gensetKeyOf(u.genset)}`), `${u.supplierId} ${u.genset}`);
  const rows = TM.indexOf(cat, CAT.gensetKeyOf);
  assert.equal(rows.length, 131);
  for (const r of rows) { assert.ok(!r.split && !/@/.test(r.key), r.id); assert.equal(r.noCode, true); assert.deepEqual(r.engines, []); }
});

test("bảng trong danh sách mà tiêu đề đổi thì không đọc, có note", () => {
  const s = sup("kaichen-genset-jiangsu");
  s.specTables[0] = { ...s.specTables[0], rows: ["| 频率[Hz] | 60", ...s.specTables[0].rows.slice(1)] };
  const notes = [], g = CAT.gensetsOf(s, notes);
  assert.equal(g.length, 5);
  assert.ok(notes.some((x) => x.n === 101 && x.reason === "bảng trong danh sách tổ máy đổi tiêu đề: không đọc"));
});

// Nhiên liệu (Khoa duyệt 13/12/2026 Q1 của ncc-0-model-tiep: FUEL_PAGES theo chữ của chính bảng / tên trang; nhánh data/nhien-lieu-khi-xang).
test("nhiên liệu theo FUEL_PAGES: liyu / stemac / sevenpower / haut n102 khí, grupel GR6500 / GR12000 xăng; tổ máy khác để trống", () => {
  const want = { "liyu-power": [38, "gas"], stemac: [7, "gas"], "sevenpower-chengdu": [1, "gas"] };
  for (const [id, [n, fuel]] of Object.entries(want)) {
    const g = sets(id).g;
    assert.equal(g.filter((o) => o.fuel === fuel).length, n, id);
    assert.ok(g.every((o) => o.fuel === fuel && o.fuelWhy), id);
  }
  for (const o of sets("liyu-power").g) assert.ok(cellsOfHead(o).every((c) => /气应用 (50|60)Hz$/.test(c)), o.model);
  assert.ok(src("stemac", 101).some((l) => l.trim() === "Geradores à Gás"));
  assert.ok(src("stemac", 101)[0].includes("GruposGeradoresGas.aspx"));
  assert.ok(lines(sup("sevenpower-chengdu").specTables.find((t) => t.n === 106)).some((l) => /^\| \| fuel \| — \| NG$/.test(l)));
  const haut = sets("haut-power").g;
  assert.deepEqual(haut.filter((o) => o.fuel).map((o) => [o.n, o.model, o.fuel]), [[102, "HT-500", "gas"]]);
  const gr = sets("grupel").g;
  assert.deepEqual(gr.filter((o) => o.fuel).map((o) => [o.model, o.fuel, o.title]).sort(), [["GR12000", "gasoline", "Portable Gasoline Generator GR12000 | Grupel"], ["GR6500", "gasoline", "Portable Gasoline Generator GR6500 | Grupel"]]);
  for (const id of ["dianbida", "kaichen-genset-jiangsu", "mtu-rolls-royce"]) assert.ok(sets(id).g.every((o) => !o.fuel), id);
  // Tên trang đổi thì mục hết hiệu lực.
  const s = sup("grupel"), i = s.specTables.findIndex((t) => t.n === 103);
  s.specTables[i] = { ...s.specTables[i], title: "Portable Generator GR6500 | Grupel" };
  assert.deepEqual(CAT.gensetsOf(s).filter((o) => o.fuel).map((o) => o.model), ["GR12000"]);
});
const cellsOfHead = (o) => String(o.header[0] || "").split("|").map((c) => c.trim()).filter(Boolean).slice(2);
