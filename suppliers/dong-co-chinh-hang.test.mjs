// node --test suppliers/dong-co-chinh-hang.test.mjs — man-dong-co-chinh-hang (Khoa 14/12/2026): doc động cơ của bản chuẩn ghi
// `makers` (id NCC hãng, từ cờ `maker` = isPartMaker, định nghĩa sẵn có) và `makerKeys` (khoá danh mục của trường có số hãng);
// web/spec-std.js makerSplit / makerSplitOld tách số hãng ↔ số NCC đúng như màn hiện.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { markMaker, isPartMaker, standardOf, OWN_ENGINE } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(HERE, "..", "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;

test("isPartMaker: hồ sơ hãng động cơ mà động cơ của hãng KHÁC thì không phải chính hãng; cùng hãng hoặc chưa rõ hãng thì là", () => {
  const cummins = { id: "cummins-engines", role: "engine_maker", names: { en: "Cummins Inc." } };
  assert.equal(isPartMaker("engine", { make: "Cummins" }, cummins), true);
  assert.equal(isPartMaker("engine", { make: "" }, cummins), true); // định nghĩa có sẵn (Khoa 30/11/2026): model chưa rõ hãng
  assert.equal(isPartMaker("engine", { make: "Weichai" }, cummins), false);
  // NCC tổ máy (kể cả bảng "Datasheet:" họ lưu lại) không bao giờ là hãng.
  assert.equal(isPartMaker("engine", { make: "Cummins" }, { id: "x", role: "genset_oem", names: { en: "Cummins Genset Co" } }), false);
});

test("markMaker ghi id NCC hãng vào `out` (chỉ nguồn không bị loại); hãng khác → không cờ, không id", () => {
  const byId = new Map([["cummins-engines", { id: "cummins-engines", role: "engine_maker", names: { en: "Cummins Inc." } }], ["g", { id: "g", role: "genset_oem" }]]);
  const mk = () => ({ a: [{ ids: ["cummins-engines", "g"] }, { ids: ["g"] }], b: [{ ids: ["cummins-engines"], _mk: [] }] });
  const out = new Set(), f = mk();
  markMaker(f, "engine", { make: "Cummins" }, byId, out);
  assert.deepEqual([...out], ["cummins-engines"]);
  assert.deepEqual(f.a.map((x) => !!x.maker), [true, false]);
  assert.equal(!!f.b[0].maker, false);
  const out2 = new Set(), f2 = mk();
  markMaker(f2, "engine", { make: "Weichai" }, byId, out2);
  assert.equal(out2.size, 0);
  assert.ok(Object.values(f2).flat().every((x) => !x.maker));
});

const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const std = (ids) => standardOf(ids.map(load), { oneSource: [], ctlFeatures: { byModel: new Map() } });

test("OWN_ENGINE: mỗi mục có NCC vai engine_maker, câu trích nằm nguyên văn trong tệp nguồn, lý do", () => {
  assert.ok(OWN_ENGINE.length >= 10);
  for (const x of OWN_ENGINE) {
    assert.equal(load(x.id).role, "engine_maker", x.id);
    assert.ok(x.why && x.n.length, `${x.id}: thiếu lý do / số nguồn`);
    const file = path.join(HERE, "sources", x.id, `${x.src}.md`);
    assert.ok(fs.readFileSync(file, "utf8").includes(x.quote), `${x.id} n${x.src}: câu trích không nằm nguyên văn trong nguồn`);
  }
});

test("C2 (Khoa 14/12/2026): model chưa rõ hãng chỉ là 'số của hãng' khi có căn cứ tự sản xuất; cameo (không căn cứ) → số NCC, cờ maker giữ", () => {
  const docs = std(["cameo-power", "yunnei-power"]);
  const eng = docs.filter((d) => d.part === "engine");
  // cameo: trang tổ máy không ghi hãng động cơ → không có makers, dù mục vẫn mang cờ maker (luật chung không đổi).
  const cp = eng.find((d) => d.id === "engine:CP190F");
  assert.ok(cp && Object.values(cp.fields).flat().some((i) => i.maker), "CP190F: cờ maker phải giữ");
  assert.equal(cp.makers, undefined);
  for (const d of eng.filter((d) => (d.suppliers || []).includes("cameo-power") && !d.suppliers.includes("yunnei-power"))) assert.equal(d.makers, undefined, d.id);
  // yunnei: trang sản phẩm động cơ của chính hãng → có makers + makerKeys.
  for (const id of ["engine:D20", "engine:YN25PLUS", "engine:D30TCIF"]) {
    const d = eng.find((x) => x.id === id);
    assert.deepEqual(d?.makers, ["yunnei-power"], id);
    assert.ok(d.makerKeys.length > 0, id);
  }
  // Doc không có makers thì không có makerKeys; doc bộ phận khác không bao giờ có.
  for (const d of docs) if (!d.makers) assert.equal("makerKeys" in d, false, d.id);
  // Nguồn MAKER_EXCLUDE (cameo n108 / n110: động cơ hãng khác trên trang tổ máy): không có makers.
  for (const id of ["engine:D2203", "engine:D3300", "engine:WP23D33E20"]) assert.equal(docs.find((d) => d.id === id)?.makers, undefined, id);
});

test("makerSplit: mục có cờ tách id hãng / id NCC (cùng số ở cả hai bên); mục không cờ và giá trị một nguồn chỉ ở bên NCC; thiếu ids → null", () => {
  const mk = new Set(["h"]);
  const f = { cylinders: [{ value: 6, suppliers: 2, ids: ["h", "a"], maker: true }, { value: 4, suppliers: 1, ids: ["b"] }, { value: 8, suppliers: 0, origin: "one-source" }] };
  const sp = S.makerSplit(f, ["cylinders", "cyl_layout"], mk);
  // `mkPart` (so-hang-tiep E): đánh dấu mục của phần hãng (powerOf gộp điều kiện trùng của một số hãng).
  assert.deepEqual(sp.mk, { cylinders: [{ value: 6, suppliers: 1, ids: ["h"], mkPart: true }] });
  assert.deepEqual(sp.ncc.cylinders.map((x) => [x.value, x.suppliers, x.ids, x.maker]), [[6, 1, ["a"], undefined], [4, 1, ["b"], undefined], [8, 0, undefined, undefined]]);
  assert.equal(S.makerSplit({ cylinders: [{ value: 6, suppliers: 1, maker: true }] }, ["cylinders"], mk), null);
  // Cờ mà id hãng không có trong makers (dữ liệu lệch): coi là NCC, không đoán.
  assert.deepEqual(S.makerSplit({ cylinders: [{ value: 6, suppliers: 1, ids: ["z"], maker: true }] }, ["cylinders"], mk).mk, {});
  // Phần hãng chỉ có HP (tờ hãng ghi HP, NCC ghi kWm): groupOf với `part` vẫn ra số.
  const pw = { power_kwm: [{ value: { kwm: 80, rpm: 1500, rating: "prime" }, suppliers: 1, ids: ["a"] }], power_hp: [{ value: { hp: 110, rpm: 1500, rating: null }, suppliers: 1, ids: ["h"], maker: true }] };
  const ps = S.makerSplit(pw, ["power_kwm", "power_hp"], mk);
  // dong-co-chuan-hoa-43 (14/12/2026): powerOf nhận phần chỉ có HP cả khi không `part` (model chỉ HP hiện bản chuẩn).
  assert.deepEqual(S.groupOf("power", ps.mk).values.map((v) => v.label), ["110 HP"]);
  assert.deepEqual(S.groupOf("power", ps.mk, String, null, { part: true }).values.map((v) => v.label), ["110 HP"]);
  assert.deepEqual(S.groupOf("power", ps.ncc, String, null, { part: true }).values.map((v) => v.label), ["80 kW"]); // nguồn không ghi chữ kWm → "kW" (man-dong-co-2 việc 2)
});

test("makerSplitOld: giá trị catalog có NCC hãng → bên hãng (chỉ id hãng), id còn lại → bên NCC; giữ số dòng, nhãn", () => {
  const sp = S.makerSplitOld([{ value: "105*135", label: "Bore", rows: 3, suppliers: ["h", "a"] }, { value: "105", label: "Bore", rows: 1, suppliers: ["b"] }], new Set(["h"]));
  assert.deepEqual(sp.mk, [{ value: "105*135", label: "Bore", rows: 3, suppliers: ["h"] }]);
  assert.deepEqual(sp.ncc, [{ value: "105*135", label: "Bore", rows: 3, suppliers: ["a"] }, { value: "105", label: "Bore", rows: 1, suppliers: ["b"] }]);
});
