// node --test suppliers/may-tau-phan-loai.test.mjs — may-tau-phan-loai (Khoa 15/12/2026 đổi ý: KHÔNG bỏ trang tổ máy tàu, thêm MỘT phân loại
// "tàu"). `marine[]` của hồ sơ NCC (chữ nguồn nói bản tàu, verify.mjs kiểm câu trích) → bản ghi web/catalog.js mang `use: "marine"`; mục có
// `lines` chỉ gắn đúng các dòng đó; mọi bản ghi khác là máy phát điện. Trang từng bỏ (#1730 huayuan n103 / n104, #1764 mecca n190 / walter
// n116, trong #1666 / #1667 power-hf n132, tecgen n142 / n838, huayuan n119 / n121, weichai-hm n301 / n312 / n316) lấy lại, loại tàu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const { MARINE_SIGN } = await import(pathToFileURL(path.join(ROOT, "verify.mjs")).href);

const RESTORED = [
  ["huayuan-weifang", 103, 16], ["huayuan-weifang", 104, 10], ["huayuan-weifang", 119, 2], ["huayuan-weifang", 121, 8],
  ["mecca-power", 190, 26], ["walter-yangzhou", 116, 53], ["power-hf", 132, 10], ["tecgen-fujian", 142, 1], ["tecgen-fujian", 838, 2],
  ["weichai-heavy-machinery", 301, 19], ["weichai-heavy-machinery", 312, 186], ["weichai-heavy-machinery", 316, 17],
];

test("trang tàu từng bỏ: lấy lại mục nguồn, bảng, tệp nguồn; mọi bản ghi của trang là tàu", () => {
  for (const [id, n, k] of RESTORED) {
    const S = load(id);
    assert.ok(S.sources.some((s) => s.n === n), `${id} n${n}: thiếu mục nguồn`);
    assert.ok(S.specTables.some((t) => t.n === n), `${id} n${n}: thiếu bảng`);
    assert.ok(fs.existsSync(path.join(ROOT, "sources", id, `${n}.md`)), `${id} n${n}: thiếu tệp nguồn`);
    assert.ok((S.marine || []).some((m) => m.n === n && !m.lines), `${id} n${n}: thiếu mục marine`);
    const r = C.fromSupplier(S, []).filter((o) => o.n === n);
    assert.equal(r.length, k, `${id} n${n}: số bản ghi`);
    assert.ok(r.every((o) => o.use === "marine" && o.useWhy), `${id} n${n}: bản ghi phải là tàu`);
  }
});

test("trang không có ở marine[] là máy phát điện; useOf", () => {
  const S = load("huayuan-weifang");
  const r = C.fromSupplier(S, []);
  // n120: mục "Marine Generator Set" nhưng trang ghi "can be used as a land power station" (không rõ) → máy phát điện.
  assert.ok(r.filter((o) => o.n === 120).every((o) => !o.use));
  assert.ok(r.filter((o) => o.n === 117).every((o) => !o.use));
  assert.equal(C.useOf({ use: "marine" }), "marine");
  assert.equal(C.useOf({}), "generator");
  assert.equal(C.useOf(null), "generator");
});

test("mục `lines` chỉ gắn đúng dòng đó (trang lẫn tàu và bờ)", () => {
  const s = {
    id: "x-ncc", status: "verified", role: "genset_oem",
    sources: [{ n: 101, url: "https://example.com/a", file: "sources/x/101.md" }],
    specTables: [{ n: 101, title: "Gensets", header: ["| Model | Engine | kVA | kW"], rows: ["| AB100 | 6BTA5.9-G2 | 100 | 80", "| AB100M | 6BTA5.9-G2 | 100 | 80"] }],
    marine: [{ n: 101, lines: ["| AB100M | 6BTA5.9-G2 | 100 | 80"], quote: "marine" }],
  };
  const r = C.fromSupplier(s, []);
  const land = r.filter((o) => o.line === "| AB100 | 6BTA5.9-G2 | 100 | 80"), sea = r.filter((o) => o.line === "| AB100M | 6BTA5.9-G2 | 100 | 80");
  assert.ok(land.length && land.every((o) => !o.use));
  assert.ok(sea.length && sea.every((o) => o.use === "marine"));
  // Không có marine[]: không bản ghi nào mang `use`.
  assert.ok(C.fromSupplier({ ...s, marine: undefined }, []).every((o) => !o.use));
  // Soát #1779 C4: hnd-henan n101 — bảng 船用主机 / 船用电站 (10 dòng) là tàu; bảng 陆用电站 / 车用 cùng trang là máy phát điện.
  const h = C.fromSupplier(load("hnd-henan"), []).filter((o) => o.n === 101);
  assert.equal(h.filter((o) => o.use === "marine").length, 10);
  assert.ok(h.filter((o) => !o.use).length >= 2 && h.filter((o) => !o.use).every((o) => /\| 191 \| 227 \|/.test(o.line)), "dòng trên bờ (191 / 227 kW) không là tàu");
});

test("mọi mục marine[] của cn/: n có bảng hoặc nguồn, câu trích có dấu hiệu tàu, lines là dòng bảng", () => {
  const dir = path.join(ROOT, "cn");
  let k = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const S = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const m of S.marine || []) {
      k++;
      assert.ok(S.sources.some((s) => s.n === m.n), `${S.id} n${m.n}`);
      assert.ok(/marine|mariner|船|ship|boat|vessel|yacht|offshore|\bccs\b|\bimo\b/i.test(m.quote), `${S.id} n${m.n}: ${m.quote}`);
      if (MARINE_SIGN) assert.ok(MARINE_SIGN.test(m.quote));
      for (const l of m.lines || []) assert.ok(S.specTables.some((t) => t.n === m.n && t.rows.includes(l)), `${S.id} n${m.n}: ${l}`);
    }
  }
  // Soát #1779: + wartsila n101, tongchai-nantong n2001 / n2002, hnd-henan n101 (10 dòng), zichai n106; − rise-power n128 (đầu phát
  // dùng chung, không bản tàu). jichai n101 / n102 (trang lẫn "marine engine" và phát điện): máy phát điện (điều phối soat-1779-1780 C1).
  assert.equal(k, 188);
  assert.ok(!load("jichai").marine);
  assert.ok(!load("rise-power").marine.some((m) => m.n === 128));
});

test("toàn bộ danh mục: số bản ghi tàu; không động cơ nào bị đổi khoá vì phân loại", () => {
  const dir = path.join(ROOT, "cn");
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const b = C.build(all);
  const n = (list) => list.reduce((a, e) => a + e.uses.filter((u) => u.use === "marine").length, 0);
  assert.equal(n(b.engines), 1388);
  assert.equal(n(b.alternators), 240);
  assert.equal(n(b.gensets), 0);
  // elitech n174: 3 dòng EPM…-M (Marine) chưa cho bản ghi nào (không mã động cơ); dòng khác của trang không là tàu.
  assert.ok(b.engines.every((e) => e.uses.every((u) => !(u.supplierId === "elitech-power" && u.n === 174 && u.use))));
});

// Khoa 15/12/2026 (qua điều phối): Gợi ý KHÔNG chọn dòng tàu, TRỪ KHI HSMT ghi rõ tàu / marine (theo ngữ cảnh tổ máy).
test("marineOfHsmt: nhận máy tàu theo ngữ cảnh tổ máy; thủy điện / Vũng Tàu / đăng kiểm / offshore không tính", async () => {
  const B = await import(pathToFileURL(path.join(ROOT, "config-bot.mjs")).href);
  for (const t of ["Mua sắm máy phát điện tàu thuỷ", "Gói thầu số 30: Mua sắm máy phát điện cho 22 tàu cá - 09", "Chủng loại máy: Máy phát điện thủy; xoay chiều, 3 pha",
    "Mua sắm động cơ diesel thuỷ đồng bộ hộp số", "Mua sắm các tổ máy phát điện diesel hàng hải", "Mua tổ hợp máy phát điện thủy", "Mua sắm các tổ hợp máy phát điện cho tàu thủy",
    "Tổ máy phát điện tàu 1", "US EPA Marine Engine Standards", "marine generator set 100 kW",
    "Loại tổ máy: Tổ máy phát điện chuyên dùng cho tàu thuỷ", "Có khả năng hoạt động bình thường khi rung lắc do sử dụng trên tàu ngoài biển"]) assert.ok(B.marineOfHsmt(t), t);
  for (const t of ["Cung cấp máy phát Diezel dự phòng 100kVA tại Đập tràn - Thủy điện Thượng Kon Tum", "tổ máy phát điện 3875KVA – Nhà máy thủy điện Nà Lơi",
    "máy phát điện thủy điện", "cách nhiệt: vải thủy tinh", "cách thành phố Vũng Tàu khoảng 250km", "giấy chứng nhận sản phẩm của tổ chức Đăng kiểm",
    "Mua 1 máy phát điện 250 kVA (Offshore power generator 250 kVA)", "Cung cấp nhiên liệu chạy máy phát điện phục vụ máy nén khí trên tàu Dầu khí 108", "Máy phát điện 500 kVA",
    "Máy phát điện dùng cho tàu hỏa", "lắp đặt trên tàu điện ngầm", "máy phát điện dùng cho thủy điện"]) assert.equal(B.marineOfHsmt(t), null, t);
  // hintsOf: chữ HSMT hoặc TÊN GÓI (tham số thứ 4).
  assert.ok(B.hintsOf("Công suất 100 kVA", "", null, "Mua sắm máy phát điện tàu thuỷ").marine);
  assert.equal(B.hintsOf("Công suất 100 kVA", "", null, "Mua sắm máy phát điện").marine, undefined);
  assert.ok(B.hintsOf("Chủng loại máy: Máy phát điện thủy").marine);
  // marineOff: MỘT chỗ quyết.
  assert.equal(B.marineOff({}, { use: "marine" }), true);
  assert.equal(B.marineOff({ marine: { quote: "x" } }, { use: "marine" }), false);
  assert.equal(B.marineOff({}, {}), false);
  const src = fs.readFileSync(path.join(ROOT, "config-bot.mjs"), "utf8");
  assert.equal((src.match(/marineOff\(/g) || []).length, 1, "candidates dùng đúng một chỗ");
});

test("candidates: dòng tàu ra khỏi ứng viên ở gói trên bờ, vào lại khi HSMT ghi tàu", async () => {
  const B = await import(pathToFileURL(path.join(ROOT, "config-bot.mjs")).href);
  const sups = ["walter-yangzhou"].map(load);
  const cat = C.build(sups);
  const run = (hints) => B.candidates(cat, B.capacity(["50 kW"]), hints, { suppliers: sups, max: 200 });
  const land = run(B.hintsOf("Máy phát điện 50 kW, 380 V, 50 Hz")), sea = run(B.hintsOf("Máy phát điện 50 kW, 380 V, 50 Hz", "", null, "Mua sắm máy phát điện tàu thuỷ"));
  // walter n114 / n115 / n116 là trang tổ máy tàu (MARINE DIESEL GENSETS); trang khác của walter là máy phát điện.
  assert.ok(land.all.every((x) => x.u.use !== "marine"), "gói trên bờ: không dòng tàu nào là ứng viên");
  assert.ok(sea.all.some((x) => x.u.use === "marine" && x.u.n === 116), "gói tàu: dòng của walter n116 là ứng viên");
});

// Soát #1779 (lỗi chặn): Tìm NCC → checkNewConfigs dựng lại hintsOf; gói tàu chỉ ghi ở TÊN gói phải vẫn nhận là tàu ở bước này.
test("checkNewConfigs: tên gói vào hintsOf (gói tàu chỉ ghi ở tên gói giữ dòng tàu); mọi lời gọi hintsOf của bot truyền tên gói", async () => {
  const B = await import(pathToFileURL(path.join(ROOT, "config-bot.mjs")).href);
  const result = { requirements: [{ item: "Công suất", requirement: "50 kW" }], configs: [{ rank: 1, engine: { model: "X" } }] };
  const sups = ["walter-yangzhou"].map(load), seen = [];
  const io = (bidName) => ({ ...(bidName == null ? {} : { bidName }), hsmtTextOf: async () => ({ text: "Chương V. Yêu cầu kỹ thuật\nMáy phát điện 50 kW, 380 V, 50 Hz" }),
    catalogMd: (cat, cap, hints) => { seen.push(B.candidates(cat, cap, hints, { suppliers: sups, max: 200 }).all.some((x) => x.u.use === "marine" && x.u.n === 116)); throw new Error("dừng"); } });
  for (const name of ["Mua sắm máy phát điện tàu thuỷ", "Mua sắm máy phát điện", undefined])
    await assert.rejects(B.checkNewConfigs("IB0000000099", result, [1], sups, B.capacity(["50 kW"]), null, io(name)), /dừng/);
  assert.deepEqual(seen, [true, false, false], "tên gói tàu → dòng walter n116 có trong danh mục đối chiếu; gói trên bờ / không tên → không");
  const src = fs.readFileSync(path.join(ROOT, "config-bot.mjs"), "utf8");
  const calls = src.split("\n").filter((l) => /\bhintsOf\(/.test(l) && !/function hintsOf\(/.test(l) && !/^\s*\/\//.test(l));
  assert.ok(calls.length >= 2);
  for (const l of calls) assert.match(l, /hintsOf\([^()]*(\([^()]*\)[^()]*)*,[^,]*bidName/, `hintsOf không nhận tên gói: ${l.trim().slice(0, 120)}`);
  const m = src.slice(src.indexOf("async function mergeFindIntoConfig("), src.indexOf("export async function checkNewConfigs("));
  assert.match(m, /doc\("configreq", key\)[^;]*bidName/, "mergeFindIntoConfig không được truyền tên gói thì đọc configreq");
  assert.doesNotMatch(src.replace(/async function mergeFindIntoConfig\(/, ""), /mergeFindIntoConfig\(key, records, \{(?![^}]*bidName)[^}]*\}\)/, "mọi lời gọi mergeFindIntoConfig truyền tên gói");
});

// C7 (may-tau-tiep, điều phối 16/12/2026): weichai-hm n301 / n312 / n316 đọc cột "Rating" (PRP → prime, COP giữ rated) và
// "Frequency (Hz)" (50 / 60) theo tiêu đề nguyên văn. Đối chiếu từng dòng với ô của bảng lưu, đọc riêng ở đây.
test("weichai-hm n301 / n312 / n316: mức công suất theo cột Rating, tần số theo cột Frequency (Hz)", () => {
  const S = load("weichai-heavy-machinery"), recs = C.fromSupplier(S, []);
  const cellsOf = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim());
  let n = 0, prime = 0;
  for (const t of S.specTables.filter((x) => [301, 312, 316].includes(x.n))) {
    const h = cellsOf(t.header[0]), ri = h.indexOf("Rating"), fi = h.indexOf("Frequency (Hz)"), pi = h.indexOf("Genset power(kW)");
    assert.ok(ri > 0 && fi > 0 && pi > 0, `n${t.n}: tiêu đề đổi`);
    t.rows.forEach((row, i) => {
      const c = cellsOf(row), o = recs.find((x) => x.n === t.n && x.row === i);
      assert.ok(o, `n${t.n} dòng ${i}: thiếu bản ghi`);
      const lvl = c[ri] === "PRP" ? "prime" : c[ri] === "COP" ? "rated" : null;
      assert.ok(lvl, `n${t.n} dòng ${i}: ô Rating "${c[ri]}"`);
      assert.deepEqual(o.power, { [lvl]: { kW: Number(c[pi]) } }, `n${t.n} dòng ${i}`);
      assert.equal(o.freq, Number(c[fi]), `n${t.n} dòng ${i}: tần số`);
      n++; if (lvl === "prime") prime++;
    });
  }
  assert.equal(n, 222);
  assert.equal(prime, 89);
});
