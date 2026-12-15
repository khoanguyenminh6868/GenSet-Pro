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
  assert.equal(k, 184);
});

test("toàn bộ danh mục: số bản ghi tàu; không động cơ nào bị đổi khoá vì phân loại", () => {
  const dir = path.join(ROOT, "cn");
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const b = C.build(all);
  const n = (list) => list.reduce((a, e) => a + e.uses.filter((u) => u.use === "marine").length, 0);
  assert.equal(n(b.engines), 1364);
  assert.equal(n(b.alternators), 240);
  assert.equal(n(b.gensets), 0);
  // elitech n174: 3 dòng EPM…-M (Marine) chưa cho bản ghi nào (không mã động cơ); dòng khác của trang không là tàu.
  assert.ok(b.engines.every((e) => e.uses.every((u) => !(u.supplierId === "elitech-power" && u.n === 174 && u.use))));
});

test("Gợi ý cấu hình: cờ MARINE_IN_SUGGEST một chỗ, mặc định giữ hành vi cũ (dòng tàu vẫn là ứng viên)", async () => {
  const src = fs.readFileSync(path.join(ROOT, "config-bot.mjs"), "utf8");
  assert.match(src, /export const MARINE_IN_SUGGEST = true;/);
  assert.equal((src.match(/MARINE_IN_SUGGEST/g) || []).length, 2, "chỉ khai báo + một chỗ dùng");
});
