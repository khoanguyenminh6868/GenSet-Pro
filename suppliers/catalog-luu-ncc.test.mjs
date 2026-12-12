// node --test suppliers/catalog-luu-ncc.test.mjs — bản đọc từng NCC của web/catalog.js
// (danh-muc-nhanh, Khoa 01/12/2026 "việc chậm: làm 3 cải tiến như em đề xuất"). catalog-worker.js giữ kết quả đọc của
// từng NCC (readsOf) trên máy và trả lại bằng useReads; danh mục phải y như dựng từ đầu. Phép so đủ 436 NCC (md5 mọi ca)
// chạy ngoài CI, xem PR; ở đây một nhóm NCC thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.join(ROOT, "..", "web", "catalog.js"), "utf8");
const TAIL = '})(typeof window !== "undefined" ? window : globalThis);';
// Mỗi lần một module mới (như một worker mới): trạng thái chung (madeFrom, bản đọc, ghi nhớ) không mang sang.
const fresh = () => { const g = {}; new Function("module", "globalThis", SRC.replace(TAIL, "})(globalThis);"))(undefined, g); return g.GenbidCatalog; };
const CN = path.join(ROOT, "cn");
const read = (ids) => ids.map((id) => JSON.parse(fs.readFileSync(path.join(CN, id + ".json"), "utf8")));
// NCC có bảng (đủ kiểu đọc: bảng dọc, bảng nhãn, tổ máy không mã, bảng rời) + hồ sơ hãng có manufacturing[] (useManufacturing).
const IDS = ["depco-power", "longkai-power", "comappower", "huatai-power", "googol-power", "eastern-lion-fuan", "tecnogen",
  "kingway-power", "deep-sea-electronics", "deif", "comap", "leroy-somer-fuzhou"].filter((id) => fs.existsSync(path.join(CN, id + ".json")));
const json = (x) => JSON.stringify(x, (k, v) => (v instanceof Set ? [...v] : v));
const full = (C, sups) => {
  const cat = C.build(sups);
  for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) { const b = C.brandOf(e); e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) }; }
  return json(cat);
};

test("nhóm thử có NCC có bảng và hồ sơ hãng", () => {
  assert.ok(IDS.length >= 10, IDS.join(" "));
  assert.ok(read(IDS).some((s) => s.manufacturing?.length));
});

test("ranh giới theo mã: phần đọc từng NCC không đọc trạng thái nạp từ NCC khác", () => {
  // rowsOf = fromSupplier + controllersIn + gensetsOf, khai báo từ fromSupplier tới trước rowsMemo; nơi sản xuất (madeFrom,
  // nạp từ mọi hồ sơ hãng) chỉ madeIn / madeDefault đọc, khai báo SAU đó.
  const reading = SRC.slice(SRC.indexOf("  function fromSupplier("), SRC.indexOf("  const rowsMemo = new WeakMap();"));
  assert.ok(reading.length > 100000);
  for (const w of ["madeFrom", "madeIn(", "madeAt(", "madeOf(", "brandOf(", "useManufacturing("]) assert.ok(!reading.includes(w), w);
  // Trạng thái biến chung của module: thêm cái mới thì phải xét lại ranh giới này (và test này).
  const lets = [...SRC.matchAll(/^  let ([^=;]+)/gm)].map((m) => m[1].trim());
  // fuelEngineKeys (nhien-lieu-p1-p2): bảng tra dựng lười từ HẰNG FUEL_ENGINES + keyOf, không nạp gì từ hồ sơ NCC nào → đọc
  // từng NCC vẫn độc lập.
  // modelMakes (model-makes, Khoa 08/12/2026): bảng tra dựng lười từ HẰNG MODEL_MAKES_LIST + keyOf, chỉ `finish` (gộp model)
  // đọc, không nằm trong phần đọc từng NCC.
  // makeKeyed (Q1 soát #1369, Khoa 08/12/2026): bảng tra dựng lười từ HẰNG MODEL_MAKES_LIST + MAKE_KEYED_SUPPLIERS + keyOf, chỉ
  // `builder` (dựng khoá, sau phần đọc từng NCC) và `modelMakeOf` đọc.
  // encRead (tran-vo-du-hai-ban, 12/12/2026): cờ của lượt đọc thứ hai trong CHÍNH một lần gọi fromSupplier (bật, đọc lại cùng NCC,
  // tắt trong finally); ngoài lần gọi đó luôn false, không mang gì từ NCC này sang NCC khác.
  assert.deepEqual(lets, ["encRead", "fuelEngineKeys", "engineCellCodes", "modelMakes", "makeKeyed"]);
  assert.ok(!reading.includes("modelMakeOf("), "MODEL_MAKES chỉ áp khi gộp model (`finish`)");
  assert.ok(!reading.includes("makeKeyedOf("), "khoá theo NCC của MODEL_MAKES chỉ ở builder");
  const maps = [...SRC.matchAll(/^  const (\w+) = new (?:Map|WeakMap)\(\);/gm)].map((m) => m[1]);
  // oldKeys (them-truong-chuan, 12/12/2026): như specKeys, nhớ một hàm THUẦN của nhãn (khoá nhãn trước NEW_SPECS), không nạp gì từ NCC.
  assert.deepEqual(maps, ["specKeys", "oldKeys", "rowsMemo", "madeFrom", "madeRe"]);
});

test("đọc riêng một NCC (module mới, không NCC nào khác) = đọc trong bản dựng cả nhóm", () => {
  const sups = read(IDS), C = fresh();
  C.build(sups);
  for (const s of sups) {
    const alone = fresh().readsOf(read([s.id])[0]);
    assert.equal(json(alone), json(C.readsOf(s)), s.id);
  }
});

test("dựng bằng bản đọc đã lưu (structuredClone) = dựng từ đầu: lưu đủ, thiếu, NCC mới / xoá, thứ tự ngược, bản hỏng", () => {
  const C0 = fresh(), sups = read(IDS), want = full(C0, sups);
  const saved = new Map(sups.map((s) => [s.id, structuredClone(C0.readsOf(s))]).filter(([, r]) => r));
  const run = (list, keep) => {
    const C = fresh();
    let used = 0;
    for (const s of list) if (keep.has(s.id) && C.useReads(s, structuredClone(keep.get(s.id)))) used++;
    return { cat: full(C, list), used };
  };
  const all = run(read(IDS), saved);
  assert.equal(all.cat, want);
  assert.equal(all.used, saved.size);
  // Thiếu một NCC (NCC mới với bản lưu).
  const less = new Map(saved); less.delete(IDS[0]);
  assert.equal(run(read(IDS), less).cat, want);
  // Một NCC bị xoá.
  const minus = IDS.slice(1);
  assert.equal(run(read(minus), saved).cat, full(fresh(), read(minus)));
  // Thứ tự NCC ngược.
  const rev = [...IDS].reverse();
  assert.equal(run(read(rev), saved).cat, full(fresh(), read(rev)));
  // Một NCC đổi (bỏ bảng cuối): bản lưu cũ của nó không được trao (khoá khác), chỉ nó đọc lại.
  const ch = read(IDS); ch[0].specTables = ch[0].specTables.slice(0, -1);
  assert.equal(run(ch, less).cat, full(fresh(), ch));
  // Bản sai dạng: useReads không nhận, NCC đọc lại.
  const bad = new Map(saved); bad.set(IDS[1], { rows: [] }); bad.set(IDS[2], { ...saved.get(IDS[2]), ctrls: [] });
  const b = run(read(IDS), bad);
  assert.equal(b.cat, want);
  assert.equal(b.used, saved.size - 2);
});
