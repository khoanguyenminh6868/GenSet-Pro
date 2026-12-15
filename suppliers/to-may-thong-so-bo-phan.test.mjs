// Chi tiết tổ máy hiện thông số chuẩn của ĐÚNG động cơ / đầu phát / BĐK đi kèm (to-may-tach-dong-co PR 2, Khoa 12/12/2026: "màn hình tổ
// máy, chưa thấy hiển thị đầy đủ các thông số chuẩn hóa"). Doc bộ phận của bản chuẩn THẬT (suppliers/cn); khối có tiêu đề riêng, trường
// trống ghi "Chưa có số" (điều phối 12/12/2026: trống có thể do bộ đọc chưa đọc được), không đơn vị mặc định, không quy đổi.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const { partDocOf } = await import(pathToFileURL(path.join(ROOT, "..", "web", "api", "specstd.js")).href);
const TM = globalThis.GenbidToMay;
const F = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8"));
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const DOCS = standardOf(["longkai-power", "biao-xiamen", "awt-aiweite"].map(sup));
// Doc như API trả cho trang (partDocOf: mục cắt như KEEP).
const apiDoc = (id) => { const d = DOCS.find((x) => x.id === id); return d && partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, d.part, d.key); };

test("bộ trường bộ phận của web/to-may.js = spec-fields.json parts.engine / alternator / controller (thứ tự, id, nhãn, đơn vị)", () => {
  for (const p of ["engine", "alternator", "controller"]) assert.deepEqual(TM.PART_FIELDS[p], F.parts[p].map((f) => ({ id: f.id, vi: f.vi, ...(f.unit ? { unit: f.unit } : {}) })), p);
});

test("động cơ 4B3.9-G1 (LG22C): mọi mục của doc có trên khối, trường trống ghi 'Chưa có số', tiêu đề nói rõ số của động cơ", () => {
  const d = apiDoc("engine:4B39G1");
  assert.ok(d, "doc engine:4B39G1");
  const html = TM.partHtml("engine", d, { country: (x) => x });
  let n = 0;
  for (const f of TM.PART_FIELDS.engine) {
    const xs = d.fields[f.id] || [];
    if (!xs.length) { assert.match(html, new RegExp(`<dd data-tmp="${f.id}" class="tmnone"><span[^>]*>Chưa có số</span></dd>`), f.id); continue; }
    for (const it of xs) { assert.ok(html.includes(TM.esc(TM.partItem("engine", f.id, it, { country: (x) => x }).text)), `${f.id} ${JSON.stringify(it.value)}`); n++; }
  }
  assert.equal(n, TM.partShownCount("engine", d));
  const has = TM.PART_FIELDS.engine.filter((f) => (d.fields[f.id] || []).length).length;
  assert.match(html, new RegExp(`${has} / ${TM.PART_FIELDS.engine.length} trường có giá trị`));
  // Công suất cơ: mức là tiêu đề, đơn vị của mục (kW), tốc độ ở ghi chú; không quy đổi HP.
  const p = TM.partItem("engine", "power_kwm", { value: { rating: "prime", rpm: 1500, kwm: 24 }, unit: "kW", cond: { rpm: 1500, rating: "prime" }, suppliers: 3 });
  assert.deepEqual(p, { head: "Liên tục (prime)", text: "24 kW", notes: ["1.500 v/p", "3 NCC ghi"] });
  assert.equal(TM.partItem("engine", "displacement", { value: 3.9, missing: ["unit"] }).text, "3,9"); // thiếu đơn vị: không tự thêm "L"
  // Khí thải không ghi thang (loc-dong-co-tiep C1, Khoa duyệt 15/12/2026): hiện chữ nguồn "Tier" / "Stage", không gán EPA / EU.
  const em = (value) => TM.partItem("engine", "emission", { value, missing: ["scale"] });
  assert.equal(em([{ scale: null, level: "2", word: "Tier" }]).text, "Tier 2"); // hanyang-weifang "T2"
  assert.equal(em([{ scale: null, level: "2", word: "Stage" }]).text, "Stage 2"); // lister-petter "Stage II"
  assert.ok(em([{ scale: null, level: "2", word: "Stage" }]).notes.includes("nguồn không ghi thang tiêu chuẩn"));
  assert.equal(em([{ scale: null, level: "2" }]).text, "2"); // mức trơn: không thêm chữ
  // "Tier 4i" giữ chữ "i" như nguồn (us-gal-tier4i 15/12/2026; wiseke-taizhou n107 403D-11G, trước đây hiện "Tier 4").
  assert.equal(em([{ scale: null, level: "4i", word: "Tier" }]).text, "Tier 4i");
  assert.equal(em([{ scale: null, level: "2", word: "Foo" }]).text, "2"); // chữ lạ: không hiện
  assert.equal(em([{ scale: "EPA Tier", level: "2" }, { scale: "EU Stage", level: "2" }]).text, "EPA Tier 2, EU Stage 2");
  assert.equal(TM.partTitle("engine", "4B3.9-G1", "Cummins"), "Thông số động cơ Cummins 4B3.9-G1");
  assert.match(TM.PART_NOTE("engine"), /không phải số nhà cung cấp ghi cho tổ máy này/);
});

test("doc null (bản chuẩn chưa có model): mọi trường 'Chưa có số', 0 trường có giá trị", () => {
  const html = TM.partHtml("controller", null);
  assert.equal((html.match(/>Chưa có số</g) || []).length, TM.PART_FIELDS.controller.length);
  assert.doesNotMatch(html, /Nguồn không ghi</);
  assert.match(html, /title="[^"]*nguồn không ghi, hoặc bộ đọc chưa đọc được"/); // chú thích khi rê chuột giữ
  assert.match(html, /0 \/ 49 trường có giá trị/);
});

test("mọi doc bộ phận của bản chuẩn (mọi NCC trong cn/): chữ không hỏng, không trường lạ, đầu phát / BĐK có mục đặc thù", () => {
  const all = fs.readdirSync(path.join(ROOT, "cn")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", f), "utf8")));
  const docs = standardOf(all).filter((d) => d.part !== "genset");
  let items = 0;
  const bad = [];
  for (const d of docs) {
    const known = new Set(TM.PART_FIELDS[d.part].map((f) => f.id));
    for (const f of Object.keys(d.fields)) if (!known.has(f)) bad.push(`${d.id} trường lạ ${f}`);
    for (const [f, xs] of Object.entries(d.fields)) for (const it of xs) {
      const x = TM.partItem(d.part, f, it, { country: (c) => c });
      items++;
      const t = [x.head, x.text, ...x.notes].join(" | ");
      if (/\[object|undefined|NaN|thiếu: |^\s*$|\{"/.test(t) || !String(x.text).trim()) bad.push(`${d.id} ${f} ${t}`);
    }
  }
  assert.deepEqual(bad.slice(0, 20), []);
  assert.ok(items > 50000, String(items));
  const r = TM.partItem("alternator", "ratings", { value: { voltage: 400, connection: "Series Star Y", phases: 3, hz: 50, duty: "continuous", insulation_rise: "105/40°C", kva: 275, kw: 220, efficiency_pct: null, winding: null }, suppliers: 1 });
  assert.deepEqual(r, { head: "400 V · 50 Hz · 3 pha", text: "275 kVA / 220 kW", notes: ["liên tục (continuous)", "Series Star Y", "tăng nhiệt 105/40°C", "1 NCC ghi"] });
  assert.deepEqual(TM.partItem("controller", "io", { value: { kind: "digital_in", count: 6 }, suppliers: 1 }), { head: "Vào số", text: "6", notes: ["1 NCC ghi"] });
  assert.equal(TM.partItem("controller", "usb", { value: true }).text, "Có");
});
