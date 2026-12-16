// Bản chuẩn (spec-standard.mjs) trên dòng THẬT của suppliers/cn. Một lần sinh dùng chung cho mọi ca (build ~1 phút).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf, FIELDS, stable, enumOf, joinKey, tidyText, planOf, batchesOf, valueOf, rowOf, TABLE } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const load = () => fs.readdirSync(path.join(ROOT, "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", f), "utf8")));
const all = load();
const built = globalThis.GenbidCatalog.build(all.filter((s) => s.status !== "incomplete"));
const docs = standardOf(all, { built });
const byId = new Map(docs.map((d) => [d.id, d]));
const sup = new Map(all.map((s) => [s.id, s]));
const fieldsOf = function* () {
  for (const d of docs) {
    if (d.part === "genset") for (const m of Object.values(d.models)) yield [d, m.fields];
    else yield [d, d.fields];
  }
};
const gov = FIELDS.parts.engine.find((f) => f.id === "governor"), asp = FIELDS.parts.engine.find((f) => f.id === "aspiration");

test("mọi id sinh ra có trong spec-fields.json", () => {
  for (const [d, fields] of fieldsOf()) for (const id of Object.keys(fields)) assert.ok(FIELDS.parts[d.part].some((f) => f.id === id), `${d.part}.${id}`);
});
test("mọi raw có dòng / bảng nguồn nó trỏ tới chứa nguyên văn", () => {
  const flat = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");
  let n = 0;
  for (const [, fields] of fieldsOf()) for (const [id, items] of Object.entries(fields)) for (const it of items) {
    // ratings point at a source file, not a table; model names are the catalog's tidied codes (tidyModel), not cell text.
    if (it.raw == null || it.src?.table == null || ["ratings", "model", "engine_model", "alternator_model"].includes(id)) continue;
    const t = sup.get(it.src.supplierId)?.specTables?.[it.src.table];
    assert.ok(t, `bảng ${stable(it.src)}`);
    const text = flat([...(t.header || []), ...(t.rows || [])].join("\n"));
    // rawJoined: the catalog joined cells of a vertical sheet ("lt | 3,3" → "3,3 L"); each figure must still be in the table.
    if (it.rawJoined) { for (const x of String(it.raw).match(/\d+(?:[.,]\d+)?/g) || []) assert.ok(text.includes(flat(x)), `${id} ${it.raw}`); }
    // CTL_VALUE_JOIN of a BĐK sheet (src.joinRow): raw = a part of row src.row + a part of row src.joinRow (rows of the other column
    // in between, easygen-2-dong / easygen-1600): each part word for word in its own row.
    else if (it.src.joinRow != null) {
      const r = flat(it.raw), a = flat(t.rows[it.src.row] ?? ""), b = flat(t.rows[it.src.joinRow] ?? "");
      assert.ok([...Array(r.length + 1).keys()].some((k) => k > 0 && k < r.length && a.includes(r.slice(0, k)) && b.includes(r.slice(k))), `${id} ${it.raw} ${stable(it.src)}`);
    }
    else if (!text.includes(flat(it.raw)) && !/^\d+(\.\d+)?$/.test(String(it.raw))) assert.fail(`${id} ${it.raw} ${stable(it.src)}`);
    n++;
  }
  assert.ok(n > 50000, `chỉ kiểm ${n}`);
});
test("luật gộp cách viết", () => {
  assert.equal(tidyText("150 X 185").text, tidyText("150 × 185").text);
  assert.equal(tidyText("150x185").text, "150 × 185");
  assert.equal(joinKey("Turbocharged & Aftercooled"), joinKey("Turbocharged and Aftercooled"));
  assert.equal(joinKey("Turbocharged, Aftercooled"), joinKey("Turbocharged / Aftercooled"));
  assert.notEqual(joinKey("1500/1800"), joinKey("1500 & 1800"));
  for (const w of ["Electronic", "Electronic Governor", "Electrical", "điện tử"]) assert.equal(enumOf(gov, w)?.value, "electronic", w);
  assert.equal(enumOf(asp, "Turbocharged and Aftercooled")?.value, "turbo_aftercooled");
  const SN = globalThis.GenbidSpecNorm, cyl = FIELDS.parts.engine.find((f) => f.id === "cylinders"), compr = FIELDS.parts.engine.find((f) => f.id === "compression");
  const read = (key, label, value, f) => valueOf(f, SN.normalize({ key, label, value }, { header: [] }), { key, label, value });
  assert.equal(read("compr", "Compression ratio", "15.0:1", compr).value, read("compr", "Compression ratio", "15 : 1", compr).value);
  const a = read("cyl", "Cylinders", "12", cyl), b = read("cyl", "Cylinders", "12 V", cyl);
  assert.equal(a.value, b.value);
  assert.deepEqual(a.missing, b.missing);
  assert.equal(b.layout, "V");
});
test("số xi lanh ghi V có cyl_layout", () => {
  const v = docs.filter((d) => d.part === "engine" && d.fields.cyl_layout?.some((x) => x.value === "V"));
  assert.ok(v.length > 100);
  for (const [, fields] of fieldsOf()) for (const x of fields.cyl_layout || []) assert.ok(["V", "inline"].includes(x.value), x.value);
});
test("tiêu hao không ghi tải có missing", () => {
  let n = 0;
  for (const [d, fields] of fieldsOf()) if (d.part === "genset") for (const x of fields.fuel_100 || []) if (!x.cond?.load) { n++; assert.ok(x.missing?.includes("load"), stable(x)); }
  assert.ok(n > 1000);
});
test("động cơ không sinh kVA từ kWm", () => {
  for (const d of docs) if (d.part === "engine") {
    assert.equal(d.fields.genset_power, undefined);
    for (const x of d.fields.power_kwm || []) assert.ok(!("kva" in x.value) && !("kw" in x.value));
  }
});
test("công suất ghi HP / PS giữ số nguồn ở power_hp, không nằm trong power_kwm", () => {
  for (const d of docs) if (d.part === "engine") {
    // "bhp": ô / nhãn nguồn ghi chữ bhp (so-hang-con-thieu, soát #1710: Perkins 403D-15G "Gross bhp").
    for (const x of d.fields.power_hp || []) { assert.match(String(x.unit), /^(hp|bhp|PS)$/); if (typeof x.value.hp === "number") assert.ok(String(x.raw).replace(/,/g, "").includes(String(x.value.hp)), stable(x)); }
    for (const x of d.fields.power_kwm || []) assert.ok(!/^(hp|bhp|PS)$/.test(String(x.unit)), stable(x));
  }
  // cn/ has no engine power written in HP today (24/11/2026), so this one case is hand-written: spec-norm gives kW, the standard keeps 100 hp.
  const f = FIELDS.parts.engine.find((x) => x.id === "power_kwm"), sp = { key: "engPower", label: "Engine power", value: "100 HP" };
  const n = globalThis.GenbidSpecNorm.normalize(sp, { header: [] });
  assert.equal(n.unit, "kW");
  const r = valueOf(f, n, sp);
  assert.equal(r.value, 100);
  assert.equal(r.unit, "hp");
});
test("Leroy-Somer, Stamford, Mecc Alte có ratings tách theo điện áp", () => {
  for (const re of [/^(TAL|LSA)/, /^(S[4-7]L|UC[ID])/, /^EC[OP]/]) {
    const hit = docs.filter((d) => d.part === "alternator" && re.test(d.key) && new Set((d.fields.ratings || []).map((x) => x.value.voltage)).size >= 2);
    assert.ok(hit.length > 0, String(re));
  }
});
test("chạy hai lần ra cùng byte", () => {
  const again = standardOf(load(), { built: globalThis.GenbidCatalog.build(load().filter((s) => s.status !== "incomplete")) });
  assert.equal(again.length, docs.length);
  for (const d of again) assert.equal(d.hash, byId.get(d.id).hash, d.id);
  assert.equal(stable(again), stable(docs));
});
test("đăng: chỉ doc đổi nội dung, doc mất ghi gone một lần, lô ≤ 200", () => {
  const a = { id: "engine:A", hash: "1" }, b = { id: "engine:B", hash: "2" };
  const p = planOf([a, b], new Map([["engine:A", "1"], ["engine:B", "x"], ["engine:C", "9"], ["engine:D", "gone"]]));
  assert.deepEqual(p.write.map((d) => d.id), ["engine:B"]);
  assert.deepEqual(p.gone.map((d) => d.id), ["engine:C"]);
  assert.equal(p.same, 1);
  const rows = Array.from({ length: 450 }, (_, i) => ({ id: `x${i}`, part: "engine", hash: "h", data: {} }));
  assert.ok(batchesOf(rows).every((x) => x.rows.length <= 200));
});

test("đăng vào bảng riêng spec_std: dòng id / part / hash / data, doc nguyên văn, gone có part", () => {
  assert.equal(TABLE, "spec_std");
  const d = docs[0], row = rowOf(d);
  assert.deepEqual(Object.keys(row).sort(), ["data", "hash", "id", "part"]);
  assert.equal(row.id, d.id); assert.equal(row.part, d.part); assert.equal(row.hash, d.hash);
  assert.equal(stable(row.data), stable(d)); // nội dung doc không đổi một byte
  const p = planOf([], new Map([["engine:C", "9"]]));
  assert.deepEqual(rowOf(p.gone[0]), { id: "engine:C", part: "engine", hash: "gone", data: p.gone[0] });
});

// Q2 bước 5 (Khoa duyệt 30/11/2026): mỗi giá trị của doc động cơ / đầu phát / BĐK ghi `ids` (NCC ghi giá trị) và `maker`.
test("ids: mọi giá trị có NCC ghi id NCC thật, sắp xếp, không trùng, đúng bằng số đếm suppliers; doc tổ máy không ghi", async () => {
  const { isPartMaker, MAKER_EXCLUDE } = await import("./spec-standard.mjs");
  let n = 0, makers = 0, excluded = 0;
  for (const d of docs) {
    if (d.part === "genset") { for (const m of Object.values(d.models)) for (const items of Object.values(m.fields)) for (const it of items) assert.equal(it.ids, undefined); continue; }
    for (const [id, items] of Object.entries(d.fields)) for (const it of items) {
      if (it.origin === "one-source") { assert.equal(it.ids, undefined); assert.equal(it.maker, undefined); continue; }
      if (!it.suppliers) { assert.equal(it.ids, undefined, `${d.id} ${id}`); assert.equal(it.maker, undefined); continue; }
      assert.ok(Array.isArray(it.ids), `${d.id} ${id}`);
      assert.equal(it.ids.length, it.suppliers, `${d.id} ${id}`);
      assert.deepEqual([...it.ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), it.ids);
      assert.equal(new Set(it.ids).size, it.ids.length);
      for (const s of it.ids) assert.ok(sup.has(s), `${d.id} ${id} ${s}`);
      const e = { make: d.make };
      const want = it.ids.some((s) => isPartMaker(d.part, e, sup.get(s)));
      // Ngoại lệ tường minh MAKER_EXCLUDE (01/12/2026): luật chung nói có cờ nhưng chỉ nguồn bị loại là của NCC hãng → không cờ.
      if (want && !it.maker && it.ids.some((s) => MAKER_EXCLUDE.some((x) => x.part === d.part && x.id === s))) { excluded++; continue; }
      assert.equal(!!it.maker, want, `${d.id} ${id}`);
      if (it.maker) { assert.equal(it.maker, true); makers++; }
      n++;
    }
  }
  assert.ok(n > 10000 && makers > 100, `${n} giá trị, ${makers} có tờ hãng`);
  assert.equal(excluded, 7, "7 giá trị không cờ vì MAKER_EXCLUDE: cameo-power n108 / n110 (7); shengdong-dongying n101 (12) không còn bản ghi từ 01/12/2026 (luật G dong-nghi-sai)");
});
// Việc A bước 5: ô dung tích có số mà bộ chuẩn hoá không đọc chắc được ("22,921 L") không là giá trị, chỉ ghi id NCC ở
// doc.unread.displacement.
test("unread: NCC bị bỏ vì không đọc chắc được số dung tích ghi ở doc.unread, không vào fields", () => {
  const engines = docs.filter((d) => d.part === "engine"), by = new Map(engines.map((d) => [d.key, d]));
  // (sua-ncc-1512 PR D: "22,921 L" của powerpack n209 nay đọc được vì trang chỉ viết phẩy thập phân — DEC_COMMA_PAGES; ví dụ còn
  // "chưa đọc chắc" là trang lẫn n189 4016-61TRG1 "61,123 L" cạnh tiêu hao "383.8")
  const d = by.get("401661TRG1");
  assert.ok(d.unread.displacement.includes("powerpack"), JSON.stringify(d.unread));
  assert.ok(!(d.fields.displacement || []).some((it) => it.ids?.includes("powerpack")), "không thành giá trị");
  const e = by.get("400623TAG3A");
  assert.ok(!(e.unread?.displacement || []).includes("powerpack"), JSON.stringify(e.unread));
  assert.ok((e.fields.displacement || []).some((it) => it.ids?.includes("powerpack")), "powerpack n209 22,921 L thành giá trị");
  let n = 0;
  for (const x of docs) {
    if (!x.unread) continue;
    assert.equal(x.part, "engine", x.id);
    assert.deepEqual(Object.keys(x.unread), ["displacement"], x.id);
    const ids = x.unread.displacement;
    assert.deepEqual([...new Set(ids)].sort(), ids, x.id);
    for (const s of ids) assert.ok(sup.has(s), `${x.id} ${s}`);
    n++;
  }
  assert.ok(n > 0);
});

test("maker: chỉ NCC role hãng đúng phần; model đã rõ hãng thì phải là hãng của chính model", async () => {
  const { isPartMaker } = await import("./spec-standard.mjs");
  const ls = { id: "leroy-somer-fuzhou", role: "alternator_maker", names: { en: "Leroy-Somer Fuzhou" } };
  assert.equal(isPartMaker("alternator", { make: "Leroy-Somer" }, ls), true);
  assert.equal(isPartMaker("alternator", { make: "Stamford" }, ls), false, "hãng ghi model hãng khác");
  assert.equal(isPartMaker("engine", { make: "Leroy-Somer" }, ls), false, "sai phần");
  // Khoa 30/11/2026: model chưa rõ hãng mà NCC là hãng của đúng loại bộ phận thì có cờ; sai loại / không phải hãng thì không.
  for (const make of [null, "", undefined]) assert.equal(isPartMaker("alternator", { make }, ls), true, `chưa rõ hãng: ${make}`);
  assert.equal(isPartMaker("engine", { make: null }, ls), false, "chưa rõ hãng nhưng sai loại");
  assert.equal(isPartMaker("controller", { make: null }, ls), false);
  assert.equal(isPartMaker("engine", { make: null }, { id: "x", role: "engine_maker", names: { en: "X" } }), true);
  assert.equal(isPartMaker("alternator", { make: null }, { id: "y", role: "genset_oem", names: { en: "Y" } }), false, "không phải hãng");
  assert.equal(isPartMaker("alternator", { make: null }, undefined), false);
  assert.equal(isPartMaker("genset", { make: null }, { id: "z" }), false, "phần không có vai hãng");
  assert.equal(isPartMaker("engine", { make: "Cummins" }, { id: "acepow-fuan", role: "genset_oem", names: { en: "Acepow" } }), false);
  assert.equal(isPartMaker("engine", { make: "Cummins" }, sup.get("dcec")), sup.has("dcec") && sup.get("dcec").role === "engine_maker");
});

// R292: một dòng bảng đọc thành cả bản ghi động cơ lẫn đầu phát vẫn tính MỘT lần cho tổ máy, nhưng model của CẢ HAI phần phải có.
test("tổ máy ghi đủ engine_model / alternator_model của mọi dòng đã đọc", () => {
  const gen = new Map(docs.filter((d) => d.part === "genset").map((d) => [d.supplierId, d.models]));
  const C = globalThis.GenbidCatalog;
  let n = 0;
  // Một dòng ghi hai model cùng phần (vd. KTA50-G8 và KTA50-GS8): như trước, chỉ model đầu; test chỉ đòi có ít nhất một model của dòng.
  for (const [list, id] of [[built.engines, "engine_model"], [built.alternators, "alternator_model"]]) {
    const want = new Map();
    for (const e of list) for (const u of e.uses) {
      if (u.kind === "genset" || !u.genset || !u.model) continue;
      const key = stable([u.supplierId, u.n, u.table, u.row, u.genset]);
      if (!want.has(key)) want.set(key, { u, models: new Set() });
      want.get(key).models.add(C.keyOf(u.model));
    }
    for (const { u, models } of want.values()) {
      // khoá tổ máy (to-may-dau-cham): giữ dấu chấm giữa hai chữ số; model nhiều động cơ (to-may-tach-dong-co) là `<khoá>@<động cơ>`
      const k = C.gensetKeyOf(u.genset), all = gen.get(u.supplierId) || {};
      const ms = Object.entries(all).filter(([x]) => x === k || x.startsWith(`${k}@`)).map(([, m]) => m);
      assert.ok(ms.length, `${u.supplierId} ${u.genset}`);
      n++;
      assert.ok(ms.some((m) => (m.fields[id] || []).some((x) => models.has(C.keyOf(x.value)))), `${u.supplierId} ${u.genset} thiếu ${id} ${[...models].join(" / ")}`);
    }
  }
  assert.ok(n > 1000, String(n));
});
