// fpt-r24 (Khoa 16/12/2026): tờ FPT R24 G-Drive Data Sheet (n1002) + bản mới tờ Unregulated G-Drive line-up (n1003), bảng RIÊNG của hồ sơ
// fpt-industrial; bộ đọc bố cục CAT.makerList (web/catalog.js MAKER_LISTS) đọc trên dữ liệu thật cn/. Số so với ảnh trang của tờ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/fpt-industrial.json", import.meta.url), "utf8"));
const table = (n) => s.specTables.find((x) => x.n === n);
const facts = (n) => C.makerAcrossFacts(s, table(n)).map((x) => `${x.model}|${x.key}=${x.value}${x.rpm ? `@${x.rpm} ${x.rating}` : ""}`);
const of = (list, model) => list.filter((x) => x.startsWith(`${model}|`));

test("R24 datasheet: hai mã xếp chồng (A01 / A02) cùng một dòng số; nền R24 (2.4 L, 4 xi lanh, 87 x 103) cho mọi mã", () => {
  const f = facts(1002);
  const r23 = ["|disp=2.4", "|cyl=4 in line", "|bore=87 x 103", "|engPower=22@1500 standby", "|engPower=22@1500 prime", "|engPower=23@1800 standby", "|engPower=23@1800 prime"];
  for (const m of ["R24MAFS01.23A01", "R24MANS01.23A02"]) assert.deepEqual(of(f, m).sort(), r23.map((x) => m + x).sort());
  assert.deepEqual(of(f, "R24MSFS01.40A01").filter((x) => /engPower/.test(x)), ["R24MSFS01.40A01|engPower=38@1500 standby", "R24MSFS01.40A01|engPower=35@1500 prime",
    "R24MSFS01.40A01|engPower=37@1800 standby", "R24MSFS01.40A01|engPower=34@1800 prime"]);
  assert.equal(new Set(f.map((x) => x.split("|")[0])).size, 6);
  assert.equal(f.length, 42);
  // Tỉ số nén / kích thước / khối lượng ghi theo "NA 20kVA" / "TC 30/40 kVA", không theo mã: không đọc.
  assert.ok(!f.some((x) => /\|(compr|dims|weight)=/.test(x)));
  // Mỗi số nằm nguyên văn trong dòng nguồn của nó; dòng có trong tệp nguồn.
  const src = fs.readFileSync(new URL("./sources/fpt-industrial/1002.md", import.meta.url), "utf8");
  for (const x of C.makerAcrossFacts(s, table(1002))) { assert.ok(x.line.includes(x.value), x.line); assert.ok(src.includes(x.line), x.line); }
  // Danh mục đọc ra đúng 6 mã (không đọc dòng thông số thành model).
  assert.deepEqual(C.fromSupplier(s).filter((r) => r.n === 1002).map((r) => r.model).sort(),
    ["R24MAFS01.23A01", "R24MANS01.23A02", "R24MSFS01.31A01", "R24MSFS01.40A01", "R24MSNS01.31A02", "R24MSNS01.40A02"]);
});

test("Unregulated bản 10/2026: 19 model, kWm netto 50 / 60 Hz, '-' không ra số; chú thích ¹ không dính tên; danh mục không đọc bảng", () => {
  const f = facts(1003);
  assert.equal(new Set(f.map((x) => x.split("|")[0])).size, 19);
  assert.deepEqual(of(f, "C13ETNP01.345A00"), ["C13ETNP01.345A00|cyl=6L", "C13ETNP01.345A00|disp=12.9", "C13ETNP01.345A00|engPower=330@1500 standby",
    "C13ETNP01.345A00|engPower=300@1500 prime", "C13ETNP01.345A00|engPower=360@1800 standby", "C13ETNP01.345A00|engPower=327@1800 prime"]);
  assert.deepEqual(of(f, "NEF45TM3.A120"), ["NEF45TM3.A120|cyl=4L", "NEF45TM3.A120|disp=4.5", "NEF45TM3.A120|engPower=118@1500 standby", "NEF45TM3.A120|engPower=107@1500 prime"]);
  assert.ok(!table(1003).rows.some((l) => /\| (N45|N67|CURSOR \d+) 1 \|/.test(l)));
  const src = fs.readFileSync(new URL("./sources/fpt-industrial/1003.md", import.meta.url), "utf8");
  for (const x of C.makerAcrossFacts(s, table(1003))) { assert.ok(x.line.includes(x.value), x.line); assert.ok(src.includes(x.line), x.line); }
  assert.ok(!C.fromSupplier(s).some((r) => r.n === 1003));
  // Bảng cũ n2001 (bản trước của cùng tờ) không đổi cách đọc.
  assert.deepEqual(C.makerAcrossFacts(s, table(2001)), []);
});

test("modelFacts: số 1500 và 1800 rpm của dòng R24 là bốn fact của hãng", async () => {
  const { modelFacts } = await import("./config-bot.mjs");
  const cat = { engines: [{ key: C.keyOf("R24MSNS01.31A02"), model: "R24MSNS01.31A02", make: "FPT", uses: [] }], alternators: [] };
  const got = (modelFacts(cat, [s], { stdKeys: true }).get(`engine:${C.keyOf("R24MSNS01.31A02")}`) || [])
    .filter((f) => (f.key === "engPrime" || f.key === "engStandby") && f.n === 1002).map((f) => `${f.key}=${f.value}@${f.rpm}`).sort();
  assert.deepEqual(got, ["engPrime=27@1500", "engPrime=30@1800", "engStandby=30@1500", "engStandby=33@1800"]);
});
