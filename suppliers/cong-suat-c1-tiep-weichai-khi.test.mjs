// cong-suat-c1-tiep (Khoa duyệt 17/12/2026, C5): bốn trang máy khí Weichai (12M26NG, 12M55 khí, WP13NG, WP6NG) chỉ có bảng HAI dòng
// model với tiêu đề "| 机型 | … | 常用功率/转速(kWm/rpm) | …" (như n1014). maker-datasheets.mjs --html nhận trang < 3 dòng bảng CHỈ
// khi mọi bảng của trang mang đúng tiêu đề đó (`enoughRows`, `WEICHAI_GAS_HEAD`); ngưỡng chung không đổi. Bảng / nguồn n1021–1024 nối
// CUỐI cn/weichai-power.json (không merge-specs, bẫy 25). Kiểm trên dữ liệu thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";
import { enoughRows, WEICHAI_GAS_HEAD, pageSheets } from "./maker-datasheets.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NS = [1021, 1022, 1023, 1024];
const HOST = { 1021: "www.weichaipower.com", 1022: "www.weichaipower.com", 1023: "service.weichai.com", 1024: "product.weichai.com" };
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "weichai-power.json"), "utf8"));
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
const sp = (s) => String(s).replace(/\s+/g, " ").trim();

test("enoughRows: ngoại lệ chỉ cho bảng đúng tiêu đề máy khí Weichai", () => {
  const gas = { header: [WEICHAI_GAS_HEAD], rows: ["| A | 1 | 4 | 1/1500 | / | 1 | / | 天然气", "| B | 1 | 4 | 1/1800 | / | 1 | / | 天然气"] };
  assert.equal(enoughRows([gas]), true);
  assert.equal(enoughRows([{ ...gas, header: ["| Engine Model | Displacement | Prime Power/Speed (kWm/rpm)"] }]), false);
  assert.equal(enoughRows([{ ...gas, rows: gas.rows.slice(0, 1) }, { header: ["| Model | kW"], rows: ["| X | 1"] }]), false, "một bảng khác tiêu đề thì không nhận");
  assert.equal(enoughRows([{ ...gas, rows: [] }]), false);
  assert.equal(enoughRows([]), false);
  assert.equal(enoughRows([{ header: ["| Model | kW"], rows: ["| a | 1", "| b | 2", "| c | 3"] }]), true, "ngưỡng chung 3 dòng giữ nguyên");
});

test("nguồn tier A trên tên miền Weichai, tiêu đề đúng bố cục, mọi dòng có nguyên văn trong tệp, pageSheets đọc lại ra y bảng", () => {
  for (const n of NS) {
    const s = rec.sources.find((x) => x.n === n);
    assert.ok(s, `n${n}: thiếu source`);
    assert.equal(s.tier, "A");
    assert.equal(new URL(s.url).hostname, HOST[n]);
    const text = fs.readFileSync(path.join(ROOT, "sources", "weichai-power", `${n}.md`), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
    assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
    const ts = rec.specTables.filter((t) => t.n === n);
    assert.equal(ts.length, 1);
    assert.deepEqual(ts[0].header, [WEICHAI_GAS_HEAD]);
    assert.equal(ts[0].rows.length, 2);
    for (const l of [...ts[0].header, ...ts[0].rows]) assert.ok(lines.has(sp(l)), `n${n}: "${l}" không có trong tệp nguồn`);
  }
});

test("bảng mới nằm cuối mảng, bảng cũ giữ thứ tự", () => {
  const ns = rec.specTables.map((t) => t.n);
  assert.deepEqual(ns.slice(-4), NS);
  assert.deepEqual(rec.sources.map((s) => s.n).slice(-4), NS);
});

test("bảng mới không dựng bản ghi danh mục", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || []), ...(cat.gensets || [])].map((e) => e.key), []);
});

test("modelFacts: công suất prime / standby + dung tích đúng hàng model, tốc độ của chính ô", () => {
  const facts = (model) => {
    const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "Weichai", uses: [] }], alternators: [] }, [only]);
    return (f.get(`engine:${C.keyOf(model)}`) || []).filter((x) => /^(eng|disp)/.test(x.key)).map((x) => `${x.key}=${x.value}${x.rpm ? "@" + x.rpm : ""}`).sort();
  };
  assert.deepEqual(facts("12M26D605E300NG"), ["disp=31.8", "engPrime=550/1500@1500"]);
  assert.deepEqual(facts("12M26D660E301NG"), ["disp=31.8", "engPrime=600/1800@1800"]);
  assert.deepEqual(facts("12M55D1588A0NG"), ["disp=65.65", "engPrime=1588/1500@1500"]);
  assert.deepEqual(facts("12M55D1580A0AG"), ["disp=65.65", "engPrime=1580/1500@1500"]);
  assert.deepEqual(facts("WP13D317E300NG"), ["disp=12.54", "engPrime=245/1500@1500", "engStandby=288/1500@1500"]);
  assert.deepEqual(facts("WP13D317E301NG"), ["disp=12.54", "engPrime=245/1800@1800", "engStandby=288/1800@1800"]);
  assert.deepEqual(facts("WP6D132E300NG"), ["disp=6.75", "engPrime=102/1500@1500", "engStandby=120/1500@1500"]);
  assert.deepEqual(facts("WP6D132E301NG"), ["disp=6.75", "engPrime=102/1800@1800", "engStandby=120/1800@1800"]);
});

test("pageSheets trên chữ đã lưu ra đúng một bảng máy khí", () => {
  for (const n of NS) {
    const text = fs.readFileSync(path.join(ROOT, "sources", "weichai-power", `${n}.md`), "utf8").split("\n").slice(3).join("\n");
    const r = pageSheets(text);
    assert.ok(enoughRows(r.sheets), `n${n}`);
  }
});
