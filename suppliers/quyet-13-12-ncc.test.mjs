// node --test suppliers/quyet-13-12-ncc.test.mjs — các quyết định số liệu Khoa duyệt 13/12/2026 (quyet-13-12-ncc; nền:
// nghiem-thu/trinh-khoa-sang-13-12.md câu 1, 2, 5, 6 và 45-ncc-0-model.md nhóm c, nhánh dieu-phoi). Dòng thật trong suppliers/cn
// và tệp nguồn suppliers/sources (không dữ liệu giả).
//   (1) kaihua-genset n122 HC-65GF-60: ROW_EXCEPTIONS `nopower` (dòng chép y số của HC-34GF-60), chữ nguồn giữ.
//   (2) pingchang-yangzhou n140 "KH420-14" = KH420-1-4 (ALT_CELL_LIST + ALT_OTHER_SUP_CELLS, mục tường minh).
//   (3) kingway-power n117 KGD250B: FUEL_PAGES khí, mức B (bảng "Engine Specifications" của trang ghi "| Fuel | Biogas").
//   (4) taylor-power n102 TM25 / TM50 / TM80: POWER_DOUBT (cần xác nhận), không kéo dải kW của động cơ.
//   (5) mwm, hiearns-changzhou: vai engine_maker; mwm đọc bố cục bảng như cũ (LAYOUT_ROLE), không sinh bản ghi rác.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split(/\r?\n/);

test("(1) kaihua n122 HC-65GF-60: công suất để trống, động cơ / đầu phát giữ; HC-34GF-60 không đổi", () => {
  const line = "| HC-65GF-60 | 38 | 35 | 1103A-33G | S1L2-J1 | 1760*760*1380 | 2290*1060*1680 | Download";
  assert.ok(src("kaihua-genset", 122).includes(line), "dòng nguyên văn trong tệp nguồn");
  const notes = [], rs = CAT.fromSupplier(sup("kaihua-genset"), notes).filter((o) => o.n === 122);
  const hc65 = rs.filter((o) => o.genset === "HC-65GF-60"), hc34 = rs.filter((o) => o.genset === "HC-34GF-60");
  assert.deepEqual(hc65.map((o) => `${o.kind} ${o.model}`).sort(), ["alternator S1L2-J1", "engine 1103A-33G"]);
  for (const o of hc65) { assert.equal(o.power, null); assert.equal(o.line, line); }
  assert.equal(hc34.length, 2);
  for (const o of hc34) assert.deepEqual(o.power, { standby: { kVA: 38 }, prime: { kVA: 35 } });
  assert.ok(notes.some((x) => x.n === 122 && x.reason === "ngoại lệ theo dòng"));
});

test("(2) pingchang n140 KH420-14 → KH420-1-4 (bản ghi đầu phát + other của động cơ); NCC khác không ghi KH420-14", () => {
  assert.ok(src("pingchang-yangzhou", 140).some((l) => l.includes("KH420-14")));
  assert.ok(src("pingchang-yangzhou", 139).some((l) => l.includes("KH420-1-4")));
  const rs = CAT.fromSupplier(sup("pingchang-yangzhou"), []).filter((o) => o.n === 140);
  assert.deepEqual(rs.map((o) => `${o.kind} ${o.model} ${o.other}`).sort(), ["alternator KH420-1-4 YC6K600-D30", "engine YC6K600-D30 KH420-1-4"]);
  const cn = path.join(ROOT, "cn");
  const others = fs.readdirSync(cn).filter((f) => f.endsWith(".json") && f !== "pingchang-yangzhou.json" && fs.readFileSync(path.join(cn, f), "utf8").includes("KH420-14"));
  assert.deepEqual(others, []);
});

test("(3) kingway n117 KGD250B: khí, mức B; trang khác của kingway không đổi", () => {
  assert.equal(src("kingway-power", 117)[82], "| Fuel | Biogas", "dòng 83 của tệp nguồn");
  const all = CAT.fromSupplier(sup("kingway-power"), []);
  const rs = all.filter((o) => o.n === 117);
  assert.deepEqual(rs.map((o) => `${o.kind} ${o.model} ${o.genset}`).sort(), ["alternator Kingway KAI250 KGD250B", "engine SC9D340D2 KGD250B"]);
  for (const o of rs) { assert.equal(o.fuel, "gas"); assert.equal(o.fuelFrom, "B"); assert.match(o.fuelWhy, /Fuel \| Biogas/); }
  assert.deepEqual(all.filter((x) => x.n !== 117 && /Engine Specifications/.test(x.fuelWhy || "")).map((x) => x.n), []);
});

test("(4) taylor TM25 / TM50 / TM80: powerDoubt, dải kW động cơ chỉ còn số của NCC khác", () => {
  const rs = CAT.fromSupplier(sup("taylor-power"), []).filter((o) => ["TM25", "TM50", "TM80"].includes(o.genset));
  assert.deepEqual(rs.map((o) => `${o.genset} ${o.model} ${o.power.rated.kW} ${!!o.powerDoubt}`).sort(),
    ["TM25 4LE2T 25 true", "TM50 KDI2504TCR 50 true", "TM80 KDI3404TCR 80 true"]);
  for (const o of rs) assert.ok(src("taylor-power", 102).includes(o.line), o.line);
  const b = CAT.build(["taylor-power", "airman", "hipower", "isuzu-motors", "keypower", "cgm-italia", "green-power-generators"].map(sup));
  const kw = (k) => b.engines.find((e) => e.key === k).kw;
  assert.deepEqual(kw("4LE2T"), [20, 22]);
  assert.deepEqual(kw("KDI2504TCR"), [32, 40]);
  assert.deepEqual(kw("KDI3404TCR"), [47.2, 52.8]);
});

test("(5) mwm / hiearns-changzhou là engine_maker; mwm không ra bản ghi từ chú thích / nhãn của tờ", () => {
  assert.equal(sup("mwm").role, "engine_maker");
  assert.equal(sup("hiearns-changzhou").role, "engine_maker");
  assert.equal(sup("bruno-generators").role, "genset_oem"); // chưa có vai "tháp đèn": chờ quyết (quyet-13-12-ncc.md)
  for (const id of ["mwm", "hiearns-changzhou"]) {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, "drafts", `${id}.json`), "utf8"));
    assert.equal(d.role, "engine_maker", `drafts/${id}.json`);
  }
  const rs = CAT.fromSupplier(sup("mwm"), []);
  const junk = rs.filter((o) => /\)$|^\d+ Hz$|^dm3$|^min-1$/.test(String(o.model || "")));
  assert.deepEqual(junk.map((o) => `${o.n} ${o.model}`), []);
});
