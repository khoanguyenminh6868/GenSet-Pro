// Tab "Tổ máy" (tab-to-may, Khoa duyệt 12/12/2026): bộ trường của web/to-may.js là BẢN SAO của spec-fields.json `parts.genset`;
// genset.voltage_adjust_range (C) cùng khoá vAdjust, không vào Gợi ý cấu hình; danh sách (dựng từ danh mục) = bản chuẩn trên các
// NCC thật nhỏ; chi tiết vẽ đủ mọi mục. So TOÀN BỘ model: `node suppliers/tab-to-may-so.mjs` (~30 s, không chạy trong test).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";
import { STD_ONLY_KEYS } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const F = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8"));
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));

test("bộ trường của web/to-may.js = spec-fields.json parts.genset (thứ tự, id, nhãn, đơn vị); mỗi trường đúng một khối", () => {
  assert.deepEqual(TM.FIELDS, F.parts.genset.map((f) => ({ id: f.id, vi: f.vi, ...(f.unit ? { unit: f.unit } : {}) })));
  const inSec = TM.SECTIONS.flatMap(([, ids]) => ids);
  assert.deepEqual([...inSec].sort(), TM.FIELDS.map((f) => f.id).sort());
  assert.equal(new Set(inSec).size, inSec.length);
});

test("C: genset.voltage_adjust_range cùng khoá vAdjust với đầu phát, không req, không vào fact của Gợi ý cấu hình", () => {
  const g = F.parts.genset.find((f) => f.id === "voltage_adjust_range"), a = F.parts.alternator.find((f) => f.id === "voltage_adjust_range");
  assert.deepEqual([g.key, g.unit, g.type, g.req], ["vAdjust", "%", "number", undefined]);
  assert.equal(a.key, g.key);
  assert.ok(STD_ONLY_KEYS.has("vAdjust"));
});

test("C: dòng tổ máy biao-xiamen AI-1500 ghi '≥5%' → doc tổ máy có 5 % (op ≥)", () => {
  const docs = standardOf([sup("biao-xiamen")]);
  const g = docs.find((d) => d.id === "genset:biao-xiamen").models.AI1500.fields.voltage_adjust_range;
  assert.deepEqual(g.map((x) => [x.value, x.unit, x.cond, x.raw]), [[5, "%", { op: "≥" }, "≥5%"]]);
  assert.equal(TM.itemsOf("voltage_adjust_range", g)[0].text, "≥ 5 %");
});

test("danh sách (từ danh mục) = bản chuẩn: cùng model, tên, công suất, tần số, động cơ, đầu phát; chi tiết vẽ đủ mục", () => {
  const list = ["superwatt-swt", "awt-aiweite", "biao-xiamen", "acepow-fuan", "tecgen-fujian", "gti-power"].map(sup);
  const rows = TM.indexOf(CAT.build(list), CAT.gensetKeyOf);
  const std = new Map();
  for (const d of standardOf(list).filter((x) => x.part === "genset")) for (const [k, m] of Object.entries(d.models)) std.set(`${d.supplierId}|${k}`, m);
  assert.deepEqual(rows.map((r) => r.id).sort(), [...std.keys()].sort());
  const set = (xs) => JSON.stringify([...new Set(xs)].sort());
  for (const r of rows) {
    const m = std.get(r.id);
    assert.equal(r.model, m.model, r.id);
    assert.equal(set(r.power.map((p) => `${p.rating} ${p.kva} ${p.kw} ${p.hz}`)), set((m.fields.power || []).map((x) => `${x.value.rating} ${x.value.kva} ${x.value.kw} ${x.value.hz}`)), r.id);
    assert.equal(set(r.freq), set((m.fields.frequency || []).map((x) => x.value)), r.id);
    assert.equal(set(r.engines.map((x) => TM.joinKey(x.model))), set((m.fields.engine_model || []).map((x) => TM.joinKey(x.value))), r.id);
    assert.equal(set(r.alternators.map((x) => TM.joinKey(x.model))), set((m.fields.alternator_model || []).map((x) => TM.joinKey(x.value))), r.id);
    assert.equal(set(r.controllers.map((x) => TM.joinKey(x.text))), set((m.fields.controller_model || []).map((x) => TM.joinKey(x.value))), r.id);
    assert.equal(TM.shownCount(m), Object.values(m.fields).reduce((a, xs) => a + xs.length, 0), r.id);
  }
  assert.ok(rows.some((r) => r.controllers.length));
  // Lọc bộ điều khiển / đầu phát: mỗi lựa chọn của facetsOf ra đúng số model ghi cạnh nó.
  const fc = TM.facetsOf(rows);
  for (const [k, xs] of [["ctl", fc.ctls], ["alt", fc.alts]]) for (const [v, n] of xs) assert.equal(TM.countsOf(rows.filter((r) => TM.matches(r, { [k]: v }))).models, n, `${k} ${v}`);
  // superwatt: tổ máy của bảng không ghi mã động cơ mang cờ noCode + hãng động cơ của bảng.
  const sc = rows.find((r) => r.id === `superwatt-swt|${CAT.keyOf("SC688")}`);
  assert.equal(sc.noCode, true);
  assert.deepEqual(sc.engineMakes, ["Cummins"]);
});

test("chữ trên màn: mức công suất, bản trần / vỏ, thiếu đơn vị không tự thêm đơn vị, nguồn [n] không câu trích", () => {
  assert.deepEqual(TM.powerLines([{ rating: "standby", kva: 688, kw: 550 }, { rating: "prime", kva: 625, kw: 500 }, { rating: "prime", kva: 630, kw: null }]).map((x) => `${x.label}: ${x.text}`),
    ["Liên tục (prime): 625–630 kVA / 500 kW", "Dự phòng (standby): 688 kVA / 550 kW"]);
  const xs = TM.itemsOf("weight", [{ value: 4600, unit: "kg", cond: { enclosure: "enclosed" } }, { value: 3300, unit: "kg", cond: { enclosure: "open" } }, { value: 3000, missing: ["enclosure", "unit"] }]);
  assert.deepEqual(xs.map((x) => [x.head, x.text, x.notes]), [["Máy trần", "3.300 kg", []], ["Máy có vỏ giảm thanh", "4.600 kg", []], ["Không ghi máy trần hay máy có vỏ giảm thanh", "3.000", ["nguồn không ghi đơn vị"]]]);
  // Chữ trên màn (Khoa 12/12/2026): "Máy trần" / "Máy có vỏ giảm thanh", ghi chú thiếu dùng cùng từ; khoá dữ liệu giữ open / enclosed.
  assert.deepEqual(TM.ENCLOSURE, { open: "Máy trần", enclosed: "Máy có vỏ giảm thanh" });
  assert.equal(TM.MISSING.enclosure, "nguồn không ghi máy trần hay máy có vỏ giảm thanh");
  assert.ok(TM.SECTIONS.some(([t]) => t === "Kích thước, khối lượng, độ ồn (theo máy trần / máy có vỏ giảm thanh)"));
  assert.deepEqual(TM.itemsOf("tank", [{ value: 200, unit: "L", cond: { enclosure: "open" } }, { value: 300, unit: "L", missing: ["enclosure"] }]).map((x) => [x.head, x.notes]), [["Máy trần", []], ["Không ghi máy trần hay máy có vỏ giảm thanh", []]]);
  assert.deepEqual(TM.condText({ enclosure: "enclosed" }), ["máy có vỏ giảm thanh"]);
  const html = TM.detailHtml({ sid: "a" }, { fields: { weight: [{ value: 3300, unit: "kg", raw: "3300 SRCQ", src: { n: 7, table: 1, row: 2 } }] } }, { srcUrl: () => "https://x/7" });
  assert.match(html, /Nguồn \[7\]/);
  assert.doesNotMatch(html, /SRCQ|<q>/);
  assert.match(html, /href="https:\/\/x\/7"/);
  // Địa chỉ không phải http(s) thì chỉ còn chữ "Nguồn [7]", không thành link (soát #1490, K1).
  const bad = TM.detailHtml({ sid: "a" }, { fields: { weight: [{ value: 3300, unit: "kg", src: { n: 7 } }] } }, { srcUrl: () => "javascript:alert(1)" });
  assert.match(bad, /Nguồn \[7\]/);
  assert.doesNotMatch(bad, /javascript:|href="[^#]/);
  // Trường trống (Khoa 13/12/2026): tên trường + "Chưa có số" gom vào MỘT mục gập ở cuối; mục không có trường nào thì không vẽ.
  // 36 trường: thêm `application` (may-tau-phan-loai, đề xuất chờ Khoa duyệt tên).
  assert.match(html, /1 \/ 36 trường có giá trị/);
  assert.equal((html.match(/>Chưa có số</g) || []).length, 35);
  assert.match(html, /<dt data-tmf="noise" class="tmnone">Độ ồn<\/dt><dd data-tmf="noise" class="tmnone">/);
  assert.match(html, /<\/dl><details class="tmempty"><summary>Chưa có số: 35 trường<\/summary>/);
  assert.equal((html.match(/<h4>/g) || []).length, 1);
});
