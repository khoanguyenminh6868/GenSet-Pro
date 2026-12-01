// node --test suppliers/fuel-p1-p2.test.mjs — diesel trong danh mục (nhien-lieu-p1-p2, Khoa 01/12/2026, sổ điều phối "01/12 03:10Z"):
// (P1) nhãn loại nhiên liệu của CHÍNH bảng NCC ghi diesel, bảng không có dấu khí / xăng / nhiên liệu khác → `fuel: "diesel"`, mức A;
// 6 bảng depco / hengke có mã động cơ đụng bảng khí của NCC khác để TRỐNG (`FUEL_A_SKIP`). (P2) tờ hãng Volvo Penta ghi
// "Fuel type | Diesel/HVO" theo CỘT dưới từng mã → bản ghi ĐỘNG CƠ mã đó ở NCC khác: diesel mức D. Tên trang "Diesel Generator"
// KHÔNG là nguồn; HFO / dual fuel để trống; "Diesel/HVO" là diesel. Mỗi ca là dòng thật trong suppliers/cn (hoặc bảng dựng từ dòng thật).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const rec = (id, n) => C.fromSupplier(real(id)).filter((r) => r.n === n);
const t = (title, rows, header = []) => ({ title, header, rows });

test("P1: depco n166 \"| Model | 4B3.9-G1 | Fuel | Diesel\" → mọi bản ghi của bảng diesel mức A", () => {
  const r = rec("depco-power", 166);
  assert.ok(r.length >= 1);
  assert.ok(r.every((x) => x.fuel === "diesel" && x.fuelFrom === "A" && x.fuelWhy === 'nhãn nhiên liệu của bảng ghi "Fuel | Diesel"'), JSON.stringify(r.map((x) => [x.model, x.fuel, x.fuelFrom])));
});

test("P1: nhãn viết khác — kubota \"| Fuel | - | Diesel fuel No.2\", hengke \"燃油规格、等级:中国0#(轻柴油)\" một ô, liangdi 燃油规格、等级, yunnei 燃料 | 柴油", () => {
  const kub = C.fromSupplier(real("kubota-japan")).filter((x) => x.fuel === "diesel");
  assert.ok(kub.length >= 20 && kub.every((x) => x.fuelFrom === "A" && /Diesel fuel No\.2/.test(x.fuelWhy)));
  const hk = C.fromSupplier(real("hengke-jiangsu")).filter((x) => x.fuel === "diesel");
  assert.ok(hk.length >= 10 && hk.every((x) => x.fuelFrom === "A" && /燃油规格、等级 \| 中国0#\(轻柴油\)/.test(x.fuelWhy)));
  assert.ok(C.fromSupplier(real("liangdi-fujian")).some((x) => x.fuel === "diesel" && /国标0#柴油/.test(x.fuelWhy)));
  assert.ok(C.fromSupplier(real("yunnei-power")).some((x) => x.fuel === "diesel" && /燃料 \| 柴油/.test(x.fuelWhy)));
  // cùng NCC: bảng ghi 燃料 | 汽油 vẫn là xăng như cũ
  assert.ok(C.fromSupplier(real("yunnei-power")).some((x) => x.fuel === "gasoline"));
});

test("P1: bảng có dấu khí / xăng → KHÔNG ghi diesel (luật cũ giữ: diesel cạnh khí = trống)", () => {
  const row = "| Model | 4B3.9-G1 | Fuel | Diesel";
  assert.deepEqual(C.fuelOf(t("Diesel Generator", [row]), "").fuel, "diesel");
  assert.equal(C.fuelOf(t("Natural Gas Generator", [row]), ""), null);
  assert.equal(C.fuelOf(t("Generator", [row, "| Gas consumption | Natural gas | 30"]), ""), null);
  assert.equal(C.fuelOf(t("Generator", [row]), "https://x.com/gas-generator/1.html"), null);
  assert.equal(C.fuelOf(t("Gasoline Generators", [row]), ""), null);
  assert.equal(C.fuelOf(t("Generator", ["| 400GF-NG | 400 | 500", row]), ""), null); // dòng mã -NG
  // nhãn ghi hai loại: không là diesel
  assert.equal(C.fuelOf(t("Generator", ["| Fuel type | Diesel / Natural gas"]), ""), null);
});

test("P1: tên trang / tiêu đề \"Diesel Generator\", nhãn cột 柴油机型号, kiểu động cơ \"4-stroke diesel\" KHÔNG cho diesel", () => {
  assert.equal(C.fuelOf(t("Diesel Generator Set", ["| 4B3.9-G1 | 20 | 25"]), "https://x.com/diesel-generator"), null);
  assert.equal(C.fuelOf(t("", ["| 4G33 | 4G33TC"], ["| 柴油机型号 | 4G33 | 4G33TC"]), ""), null);
  assert.equal(C.fuelOf(t("", ["| Engine Type | 4-stroke diesel"]), ""), null);
  assert.equal(C.fuelOf(t("", ["| Fuel Con.(L/H) | 6.7 | Fuel capacity tank | 60 L"]), ""), null);
  assert.equal(C.fuelOf(t("", ["| Fuel consumption | Diesel 6.7 L/h"]), ""), null);
});

test("HFO / dual fuel → trống; \"Diesel/HVO\" → diesel", () => {
  assert.equal(C.fuelOf(t("", ["| Fuel type | 380cSt/50°C HFO"]), ""), null);
  assert.equal(C.fuelOf(t("", ["| Fuel type | | 轻油 | 180cSt/50℃ HFO"]), ""), null);   // gdf-guangzhou n118
  assert.equal(C.fuelOf(t("", ["| Fuel type | Dual fuel (diesel + natural gas)"]), ""), null);
  assert.equal(C.fuelOf(t("Dual fuel ready D8", ["| Fuel type | Diesel"]), ""), null);
  assert.equal(C.fuelOf(t("", ["| Fuel specification | Fuel oil"]), ""), null);           // wartsila
  assert.deepEqual(C.fuelOf(t("Technical data - D8", ["| Fuel type | Diesel/HVO | Diesel/HVO"]), ""), { fuel: "diesel", from: "A", why: 'nhãn nhiên liệu của bảng ghi "Fuel type | Diesel/HVO"' });
  // bản ghi thật của gdf-guangzhou (HFO) và wartsila không có diesel
  for (const id of ["gdf-guangzhou", "wartsila"]) assert.ok(C.fromSupplier(real(id)).every((x) => x.fuel !== "diesel"), id);
});

test("6 bảng loại trừ (mã động cơ đụng bảng khí yingtai n114 / huayuan n105): TRỐNG", () => {
  for (const [id, n] of [["depco-power", 2645], ["depco-power", 2637], ["depco-power", 2493], ["depco-power", 2527], ["depco-power", 2456], ["hengke-jiangsu", 2012]]) {
    const r = rec(id, n);
    assert.ok(r.length, `${id} n${n} có bản ghi`);
    assert.ok(r.every((x) => x.fuel === undefined), `${id} n${n}`);
  }
  // bảng depco khác cùng mẫu vẫn diesel
  assert.ok(rec("depco-power", 2644).every((x) => x.fuel === "diesel" && x.fuelFrom === "A"));
});

// Cột "Fuel type" của tờ Volvo Penta, đọc lại từ cn/volvo-penta.json: mã (ô tiêu đề là mã sạch) -> giá trị ô cùng cột.
function volvoColumns() {
  const m = new Map();
  for (const tb of real("volvo-penta").specTables) {
    const h = C.cellsOf((tb.header || [])[0] || "");
    const f = (tb.rows || []).map((l) => C.cellsOf(l)).find((cs) => /^fuel type$/i.test(String(cs[0]).trim()));
    if (!f || f.length !== h.length) continue;
    for (let i = 1; i < h.length; i++) if (C.isCode(h[i].trim()) && !/\bHz\b/i.test(h[i])) m.set(C.keyOf(h[i]), { code: h[i].trim(), v: f[i].trim(), n: tb.n });
  }
  return m;
}

test("P2: danh sách Volvo Penta khớp đúng cột \"Fuel type\" của tờ hãng (31 khoá Diesel/HVO, TWG1781GE khí không có)", () => {
  const cols = volvoColumns();
  const dsl = [...cols].filter(([, x]) => x.v === "Diesel/HVO").map(([k]) => k).sort();
  assert.equal(dsl.length, 31);
  assert.equal(cols.get("TWG1781GE").v, "Natural gas");
  const all = C.build(fs.readdirSync(new URL("./cn/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => real(f.slice(0, -5))));
  const got = new Set(), wrong = [];
  for (const e of all.engines) for (const u of e.uses) if (u.fuelFrom === "D" && /Volvo Penta/.test(u.fuelWhy || "")) { got.add(C.keyOf(u.model)); if (!dsl.includes(C.keyOf(u.model)) || u.fuel !== "diesel" || u.kind !== "engine") wrong.push(u.model); }
  assert.deepEqual(wrong, []);
  assert.ok(got.size >= 25 && [...got].every((k) => dsl.includes(k)));
  // mỗi bản ghi nhận đúng cột của chính mã
  for (const e of all.engines) for (const u of e.uses) if (/Volvo Penta/.test(u.fuelWhy || "")) assert.ok(u.fuelWhy.includes(`dưới cột ${cols.get(C.keyOf(u.model)).code}`), u.fuelWhy);
});

test("P2: bản ghi thật — TAD1345GE-B của agg-fuzhou diesel D; mã không trong danh sách (TAD1350GE 60 Hz) và đầu phát không nhận", () => {
  const a = C.fromSupplier(real("agg-fuzhou")).filter((x) => x.kind === "engine" && C.keyOf(x.model) === "TAD1345GEB");
  assert.ok(a.length);
  assert.ok(a.every((x) => x.fuel === "diesel" && x.fuelFrom === "D" && x.fuelWhy === 'tờ hãng động cơ Volvo Penta (volvo-penta n105) ghi "Fuel type | Diesel/HVO" dưới cột TAD1345GE-B'), JSON.stringify(a.map((x) => [x.n, x.fuel, x.fuelFrom])));
  const r = C.fromSupplier(real("agg-fuzhou"));
  assert.ok(r.filter((x) => x.kind !== "engine").every((x) => !/Volvo Penta/.test(x.fuelWhy || "")));
});
