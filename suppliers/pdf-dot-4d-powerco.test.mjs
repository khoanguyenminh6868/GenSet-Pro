// PDF đợt 4d (Khoa duyệt 13/12/2026): tờ powerco-systems "Data-Sheet-PCS…" đọc đầy đủ (powercoPCS, `multi`) THAY bảng "Tìm NCC"
// n2001–2012 cùng URL; mỗi tờ 2–4 tổ máy theo cột, mỗi tổ máy × tần số một bản ghi với đúng cột của nó.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "powerco-systems.json"), "utf8"));
const sheets = cn.specTables.filter((t) => C.isSheetNo(+t.n));
const recs = C.fromSupplier(cn).filter((o) => C.isSheetNo(+o.n));
const one = (kind, genset, freq, n) => recs.filter((o) => o.kind === kind && o.genset === genset && o.freq === freq && (!n || o.n === n));
const spec = (o, key) => o.specs.filter((s) => s.key === key).map((s) => s.value);

test("mỗi PDF còn đúng một bảng: 13 tờ n1001–1013, không còn bảng / nguồn n2001+", () => {
  assert.deepEqual(sheets.map((t) => t.n), [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012, 1013]);
  assert.ok(!cn.specTables.some((t) => t.n >= 2001 && t.n <= 2999));
  assert.ok(!cn.sources.some((s) => s.n >= 2001 && s.n <= 2999));
  const urls = cn.sources.filter((s) => C.isSheetNo(s.n)).map((s) => s.url);
  assert.equal(new Set(urls).size, 13);
  for (const t of sheets) {
    const body = fs.readFileSync(path.join(ROOT, "sources", "powerco-systems", `${t.n}.md`), "utf8").split("\n").map((l) => l.trim());
    for (const r of t.rows) assert.ok(body.includes(r), `n${t.n}: ${r}`);
    // đọc lại từ các dòng đã giữ ra y kết quả đọc cả tờ
    const full = C.sheetPick("powerco-systems", body);
    assert.equal(JSON.stringify(C.sheetPick("powerco-systems", t.rows)), JSON.stringify(full));
  }
  assert.equal(recs.length, 281);
});

test("PCS65P: 50 Hz và 60 Hz là hai bản ghi, mỗi bản đúng cột và đúng khối tần số", () => {
  const [a] = one("engine", "PCS65P", 50), [b] = one("engine", "PCS65P", 60);
  assert.deepEqual(a.power, { prime: { kVA: 65, kW: 52 }, standby: { kVA: 72, kW: 57.6 } });
  assert.deepEqual(b.power, { prime: { kVA: 74, kW: 59.2 }, standby: { kVA: 81, kW: 64.8 } });
  assert.equal(a.model, "1104A-44TG1");
  assert.deepEqual(a.makes.map((m) => m.name), ["Perkins"]);
  assert.deepEqual(spec(a, "speed"), ["1500rpm"]); assert.deepEqual(spec(b, "speed"), ["1800rpm"]);
  assert.deepEqual(spec(a, "engPower"), ["58.4", "64.3"]); assert.deepEqual(spec(b, "engPower"), ["68.6", "75.5"]);
  assert.deepEqual([spec(a, "fuel"), spec(a, "fuel75"), spec(a, "fuel50")], [["14.8"], ["11.2"], ["8"]]);
  assert.deepEqual(spec(b, "fuel"), ["17.7"]);
  assert.deepEqual(spec(a, "compr"), ["17.25:1"]); assert.deepEqual(spec(a, "weight"), ["1100"]);
  // PCS100P (cột 3) có số riêng của nó
  const [c] = one("engine", "PCS100P", 50);
  assert.deepEqual(spec(c, "compr"), ["18.2:1"]); assert.deepEqual(spec(c, "coolant"), ["12.6"]);
});

test("ba đầu phát là ba lựa chọn: mỗi đầu phát một bản ghi của đúng cột tổ máy, động cơ không gán đầu phát", () => {
  const alts = one("alternator", "PCS65P", 50);
  assert.deepEqual(alts.map((o) => [o.model, o.makes.map((m) => m.name).join()]), [["ECP32-1L", "Mecc Alte"], ["UCI224F", "Stamford"], ["TAL044A", "Leroy-Somer"]]);
  assert.ok(alts.every((o) => o.other === "1104A-44TG1"));
  assert.equal(one("engine", "PCS65P", 50)[0].other, null);
  // PCS8P–20P: cột bảng động cơ ghi "PCS12P" (bảng công suất "PCS13P"): số động cơ theo mã, đầu phát không đọc
  assert.equal(one("alternator", "PCS13P", 50).length, 0);
  assert.deepEqual(spec(one("engine", "PCS13P", 50)[0], "bore"), ["84 x 90"]);
});

test("ô không chắc cột / số trái luật: không đọc", () => {
  // 60 Hz "N/A" → không bản ghi; PCS30P 60 Hz prime "24 | 27" không là cặp; PCS910P 60 Hz prime > standby
  assert.equal(one("engine", "PCS135P", 60).length, 0);
  assert.deepEqual(one("engine", "PCS30P", 60)[0].power, { standby: { kVA: 35.6, kW: 28.5 } });
  assert.equal(one("engine", "PCS910P", 60).length, 0);
  // "| Aspriation: | Natural" + "| Turbo charged | Turbo charged": không đọc cả dòng
  assert.deepEqual(spec(one("engine", "PCS30P", 50)[0], "asp"), []);
  // "| Power at Flywheel: kw | 763 | 842" (3 cột): không đọc
  assert.deepEqual(spec(one("engine", "PCS1000P", 60)[0], "engPower"), []);
  // PCS350P 60 Hz "110% 87 / 100% 88": tiêu hao trái thứ tự → không đọc
  assert.deepEqual(spec(one("engine", "PCS350P", 60)[0], "fuel"), []);
  // "18:2:1" không là tỉ số nén
  assert.deepEqual(spec(one("engine", "PCS135P", 50)[0], "compr"), []);
  // 1103A-33TG2 "4 In line": bỏ riêng ô (POWERCO_DROP), giữ dung tích / nòng
  const [g] = one("engine", "PCS60P", 50);
  assert.deepEqual(spec(g, "cyl"), []);
  assert.deepEqual(spec(g, "disp"), ["3.3 Litre"]);
  assert.ok(g.lines.rows.includes("| Number of Cylinder: | 3 In line | 3 In line | 4 In line"));
});

test("PCS225P có hai cấu hình (1206 n1005, 1506 n1006), không lẫn số", () => {
  const a = one("engine", "PCS225P", 50, 1005)[0], b = one("engine", "PCS225P", 50, 1006)[0];
  assert.equal(a.model, "1206A-E70TTAG2"); assert.equal(b.model, "1506A-E88TAG2");
  assert.deepEqual(spec(a, "disp"), ["7 Litre"]); assert.deepEqual(spec(b, "disp"), ["8.8 Litre"]);
});
