// node --test suppliers/so-hang-tiep-a.test.mjs — so-hang-tiep A (điều phối 15/12/2026, nối #1725; Khoa hỏi vì sao 1103A-33TG1 thiếu số
// của hãng): dòng của TỆP NGUỒN tờ hãng mà bảng `specTables` bỏ (makerSourceUses): "| Number of cylinders | 3 vertical in-line",
// "Total lubrication system" + "| capacity | 7.9 litres" (nhãn vỡ hai hàng), "12 volt starter motor …" dưới "Electrical equipment",
// "| Combustion system | Direct injection". Mục vào Bag riêng với `ext` (Gợi ý cấu hình không thấy); cờ `maker` chỉ nhờ `ext` mang
// `extMaker` để std-engine.mjs noExt bỏ cùng.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf, makerSourceIndex, makerSourceUses } from "./spec-standard.mjs";
import { engineStd, noExt } from "./std-engine.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(HERE, "sources", id, `${n}.md`), "utf8");
const lines = (id, n) => src(id, n).split(/\r?\n/).map((l) => l.trim());
const PERKINS = load("perkins");
const P = standardOf([PERKINS]);
const docOf = (docs, key) => docs.find((d) => d.id === `engine:${key}`);
const mk = (d, fid, id) => (d.fields[fid] || []).filter((it) => it.maker && (it.ids || []).includes(id));

test("1103A-33TG1 (n1032): xi lanh 3, dầu 7.9 litres, điện áp 12 V, phun Direct injection — cờ hãng, ext, raw nguyên văn trong tệp nguồn", () => {
  const d = docOf(P, "1103A33TG1");
  assert.ok(d.makers.includes("perkins"));
  for (const k of ["cyl", "oil", "elecv", "fuelsys"]) assert.ok(d.makerKeys.includes(k), `makerKeys thiếu ${k}`);
  const got = (fid) => mk(d, fid, "perkins").map((it) => [it.value, it.unit ?? null, it.raw, it.src.n, it.ext]);
  // PR #1696 thêm tờ perkins.com n1070 (bản tin 1103A-33G / TG1 / TG2): bảng của tờ ghi "| Cylinders | 3" và "| Total lubricating oil
  // capacity, litres (US gal) | 8.3 (2.2)" → xi lanh 3 của Perkins vào bản chuẩn qua đường THƯỜNG (fact tờ, Gợi ý thấy), không còn mục
  // `ext` của dòng nguồn n1032; dầu: hai tờ ghi khác nhau (n1070 8.3, n1032 7.9), giữ cả hai, nhãn đúng nguồn (sua-1696-b1).
  assert.deepEqual(got("cylinders"), [[3, null, "3", 1070, undefined]]);
  // so-hang-tiep D: "7.9 litres" đọc ra 7.9 L; "8.3 (2.2)" dưới nhãn "litres (US gal)" đọc ra 8.3 L theo đơn vị nhãn (us-gal-tier4i,
  // Khoa chốt 15/12/2026; raw giữ nguyên văn). Khác số 7.9 → vẫn hai mục.
  assert.deepEqual(got("oil_capacity"), [[8.3, "L", "8.3 (2.2)", 1070, undefined], [7.9, "L", "7.9 litres", 1032, ["perkins"]]]);
  assert.deepEqual(got("electrical_vdc"), [[12, "VDC", "12 volt", 1032, ["perkins"]]]);
  assert.deepEqual(got("fuel_system"), [["Direct injection", null, "Direct injection", 1032, ["perkins"]]]);
  const L = lines("perkins", 1032);
  assert.ok(L.includes("| Number of cylinders | 3 vertical in-line"));
  assert.equal(L[L.indexOf("| capacity | 7.9 litres") - 1], "Total lubrication system");
  assert.ok(L.includes("| 12 volt starter motor and 12 volt 65 amp alternator | with DC output"));
  assert.ok(L.includes("| Combustion system | Direct injection"));
  // Các dòng này không có trong bảng của tờ (makerSheet bỏ vì ô không khớp mẫu catalog): bộ đọc đọc thẳng tệp nguồn.
  const t = PERKINS.specTables.find((x) => x.title === "Datasheet: 1103A-33TG1");
  assert.ok(!t.rows.some((r) => /Number of cylinders|capacity \| 7\.9|starter motor|Combustion system/.test(r)));
});

test("điện áp đề: chỉ dòng dưới 'Electrical equipment'; '24 volt starter motor' dưới 'Optional equipment' (1104C-44TAG2 n1035) không lấy", () => {
  const d = docOf(P, "1104C44TAG2");
  assert.deepEqual(mk(d, "electrical_vdc", "perkins").map((it) => it.value), [12]);
  assert.ok(lines("perkins", 1035).includes("| 24 volt starter motor | Cycle | 4 stroke"));
});

test("tờ họ model ('Datasheet: 4008TAG1A/2A', n1041) không đọc dòng nguồn; '| DP086CE | 50/60Hz' không phải họ model", () => {
  const keys = new Set(["4008TAG1A", "4008TAG2A", "DP086CE"]);
  const idx = makerSourceIndex([PERKINS, load("hd-hyundai-infracore")], keys);
  assert.equal(idx.get("4008TAG1A"), undefined);
  assert.deepEqual((idx.get("DP086CE") || []).map((x) => [x.s.id, x.n]), [["hd-hyundai-infracore", 1010]]);
});

test("Mitsubishi: 'Cylinder configuration | 12/60°V' → 12 xi lanh; S12H-PTA n1003 '16/60°V' với 150 x 175 mm, 37.11 l (= 12 xi lanh) tự mâu thuẫn → bỏ", () => {
  const M = standardOf([load("mitsubishi-engines"), load("agg-fuzhou")]); // agg-fuzhou chào các model này (doc cần NCC chào)
  assert.deepEqual(mk(docOf(M, "S12RPTA"), "cylinders", "mitsubishi-engines").map((it) => [it.value, it.raw]), [[12, "12/60°V"]]);
  assert.deepEqual(mk(docOf(M, "S12HPTA"), "cylinders", "mitsubishi-engines"), []);
  assert.ok(lines("mitsubishi-engines", 1003).includes("| Cylinder configuration | 16/60°V"));
  assert.deepEqual(mk(docOf(M, "S12HPTA"), "fuel_system", "mitsubishi-engines").map((it) => it.raw), ["direct injection"]);
});

test("HD Hyundai '| 1,500 RPM (50Hz) | 1,800 RPM (60Hz)' → tốc độ 1500 / 1800 rpm; dòng sạc '24V x 80A' → 80 A", () => {
  const H = standardOf([load("hd-hyundai-infracore"), load("aosif")]), d = docOf(H, "DP126CAK");
  assert.deepEqual(mk(d, "speed", "hd-hyundai-infracore").map((it) => [it.value, it.raw]).sort(), [[1500, "1,500 RPM (50Hz)"], [1800, "1,800 RPM (60Hz)"]]);
  assert.deepEqual(mk(d, "charging_current", "hd-hyundai-infracore").map((it) => [it.value, it.unit, it.raw]), [[80, "A", "24V x 80A"]]);
});

test("Cummins: 'Starting voltage | 24-volt' → 24 V; dung tích '50.3 litre (3067 in.3)' → 50,3 L, QSB7-G5 '(275 in.3)' không thêm mục", () => {
  const K = standardOf([load("cummins-engines"), load("agg-fuzhou"), load("aosif")]);
  assert.deepEqual(mk(docOf(K, "VTA28G6"), "electrical_vdc", "cummins-engines").map((it) => [it.value, it.raw]), [[24, "24-volt"]]);
  assert.deepEqual(mk(docOf(K, "QSB7G5"), "electrical_vdc", "cummins-engines").map((it) => [it.value, it.raw]), [[12, "12 volt, negative ground"]]);
  // dung-tich-in3 C2 (điều phối 15/12/2026): "50.3 litre (3067 in.3)" → 50,3 L của hãng; "6.69 litre (275 in.3)" (QSB7-G5, 275 in³ =
  // 4,51 L) không cùng thể tích → không thêm mục (không có mục "ambiguous" của hãng).
  assert.ok(mk(docOf(K, "KTA50G3"), "displacement", "cummins-engines").some((it) => it.value === 50.3 && it.unit === "L"));
  const q = docOf(K, "QSB7G5");
  assert.ok(!q || !(q.fields.displacement || []).some((it) => (it.ids || []).includes("cummins-engines") && (it.missing || []).length));
  const n = SN.normalizeRecord({ specs: [{ key: "elecv", label: "Starting voltage", value: "24-volt, negative ground" }] })[0];
  assert.equal(n.num, 24); assert.equal(n.unit, "VDC");
});

// Ca thật: 1206F-E70TTAG3 (mpmc-powertech n1327 "6 & Vertical inline" + dòng nguồn tờ Perkins): xi lanh 6 của Perkins CHỈ nhờ `ext`.
// (1103A-33TG1 không còn dùng được cho ca này từ PR #1696: tờ perkins.com n1070 ghi xi lanh trong bảng, Perkins vào qua đường thường.)
test("Gợi ý cấu hình: noExt bỏ id ext VÀ cờ maker chỉ nhờ ext (extMaker) — engineStd của 1206F-E70TTAG3 y như khi không có bộ đọc", () => {
  const sups = [PERKINS, load("mpmc-powertech")];
  const d = docOf(standardOf(sups), "1206FE70TTAG3");
  const cyl = d.fields.cylinders.find((it) => it.value === 6);
  assert.ok(cyl.ext.includes("perkins") && cyl.maker && cyl.extMaker);
  const bot = noExt(d.fields.cylinders).find((it) => it.value === 6);
  assert.ok(!bot.ids.includes("perkins") && bot.maker === undefined && bot.extMaker === undefined && bot.ext === undefined);
  // Không bộ đọc (tắt textOf): cùng danh sách.
  const off = makerSourceUses([], [], "1103A33TG1", null);
  assert.deepEqual(off, []);
  const std = engineStd(d.fields);
  assert.ok(!(std.cyl || []).some((it) => (it.ids || []).includes("perkins") && it.maker));
});
