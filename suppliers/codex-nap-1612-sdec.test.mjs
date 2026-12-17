// codex-nap-1612 (Khoa 16/12/2026: sdec.vn được dùng làm nguồn SDEC): bảng "Công suất máy phát điện (kVA) | Model động cơ | Công suất
// động cơ (kW)" của trang dòng Z / H / D sdec.vn, chỉ dòng có mã khớp ĐÚNG mã NCC (n1001–1003), đọc bằng MAKER_LISTS.sdec.
// n1004 (trang VK) chỉ là nguồn: cùng số bảng n2012 (sdeciepower.com), không nhân bản bảng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "sdec.json"), "utf8"));
const sp = (s) => String(s).replace(/\s+/g, " ").trim();
const NS = [1001, 1002, 1003];
const only = (ns) => ({ ...rec, specTables: rec.specTables.filter((t) => ns.includes(t.n)) });
const facts = (model) => {
  const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "SDEC", uses: [] }], alternators: [] }, [only(NS)]);
  return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}@${x.rpm}`).sort();
};

test("nguồn sdec.vn n1001–1004: tệp có thật, mọi dòng bảng nguyên văn trong tệp, mỗi dòng ghi đúng mã ở ô mã", () => {
  for (const n of [...NS, 1004]) {
    const s = rec.sources.find((x) => x.n === n);
    assert.ok(s, `n${n}`);
    assert.equal(new URL(s.url).hostname, "sdec.vn");
    assert.equal(s.tier, "A");
    const text = fs.readFileSync(path.join(ROOT, s.file), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
    assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
    for (const q of s.quote) assert.ok(lines.has(sp(q)), q);
    for (const t of rec.specTables.filter((x) => x.n === n)) for (const l of [...t.header, ...t.rows]) assert.ok(lines.has(sp(l)), `n${n}: ${l}`);
  }
  assert.equal(rec.specTables.filter((t) => t.n === 1004).length, 0, "n1004 chỉ là nguồn");
  for (const t of rec.specTables.filter((x) => NS.includes(x.n))) for (const l of t.rows) assert.equal(l.split("|").length - 1, 13, l);
});

test("bảng mới không dựng bản ghi danh mục (catalog: false, bẫy (19))", () => {
  const cat = C.build([only(NS)]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), []);
});

test("modelFacts: công suất động cơ theo đúng cột, '/' không ra số, ô 3000 rpm không đọc", () => {
  assert.deepEqual(facts("4Z2.3-G12"), ["engPrime=21@1800", "engStandby=23@1800"]);
  assert.deepEqual(facts("4Z3.2-G11"), ["engPrime=32@1500", "engStandby=35@1500"]);
  assert.deepEqual(facts("4HT4.3-G22"), ["engPrime=62@1500", "engPrime=67@1800", "engStandby=68@1500", "engStandby=74@1800"]);
  assert.deepEqual(facts("6DTAA8.9-G33"), ["engPrime=230@1500", "engPrime=255@1800", "engStandby=253@1500", "engStandby=282@1800"]);
  // Không gán theo dải: 4Z3.2-G21 chỉ có số của CHÍNH dòng ghi mã đó (sdec-nap-not, Khoa 17/12/2026 nạp nốt dòng đúng mã),
  // không lấy số của cột "4Z3.2 (G41-G42)" ở bảng thông số đầu trang.
  assert.deepEqual(facts("4Z3.2-G21"), ["engPrime=32@1500", "engPrime=38@1800", "engStandby=35@1500", "engStandby=42@1800"]);
});

test("MAKER_LISTS.sdec: dòng 3000 rpm của trang (3Z1.1-G41) không ra số", () => {
  const line = "| 16 | 18 | / | / | 3Z1.1-G41 | 16.8（3000） | 18.5（3000） | / | / | L3 | SAE5#6.5\" | ECU | CN Ⅳ";
  const t = { n: 1001, title: "t", header: [rec.specTables.find((x) => x.n === 1001).header[0]], rows: [line] };
  assert.deepEqual(C.makerAcrossFacts(rec, t), []);
});
