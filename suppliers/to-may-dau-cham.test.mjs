// Khoá tổ máy giữ dấu chấm giữa hai chữ số (to-may-dau-cham, Khoa duyệt 12/12/2026): catalog.js `gensetKeyOf` cho build().gensets,
// phần "Genset rows" của spec-standard.mjs và tab Tổ máy (GenbidToMay.indexOf). Trước đó `keyOf` bỏ mọi dấu chấm nên 60 khoá của
// 15 NCC gộp hai (một khoá ba) tổ máy khác hẳn công suất / động cơ thành một. Động cơ / đầu phát / BĐK vẫn `keyOf` (một mã viết có /
// không dấu chấm). Dòng thật trong suppliers/cn.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";
import { dupKind } from "./spec-value-check.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const LIST = ["kangwo-guangdong", "excel-power-ningde", "tecnogen", "zhengdian-zhengzhou"].map(sup);
const ROWS = TM.indexOf(CAT.build(LIST), CAT.gensetKeyOf);
// Một MODEL (`<NCC>|<khoá model>`): model tách theo động cơ (to-may-tach-dong-co) có nhiều dòng cấu hình, gom lại để so như trước.
const row = (id) => {
  const xs = ROWS.filter((r) => r.mid === id);
  return xs.length <= 1 ? xs[0] : { ...xs[0], uses: xs.flatMap((r) => r.uses), power: xs.flatMap((r) => r.power), engines: xs.flatMap((r) => r.engines), alternators: xs.flatMap((r) => r.alternators) };
};
const pow = (r) => r.power.map((p) => `${p.rating} ${p.kva}/${p.kw} ${p.hz ?? ""}`.trim()).sort();

test("gensetKeyOf: giữ dấu chấm giữa hai chữ số, còn lại như keyOf", () => {
  assert.equal(CAT.gensetKeyOf("GKW-1.5GF"), "GKW1.5GF");
  assert.equal(CAT.gensetKeyOf("GKW-15GF"), "GKW15GF");
  assert.equal(CAT.gensetKeyOf("EP-PE11.25"), "EPPE11.25");
  assert.equal(CAT.gensetKeyOf("EP-PE112.5"), "EPPE112.5");
  assert.equal(CAT.gensetKeyOf("PK36TSX*"), CAT.gensetKeyOf("PK36TSX")); // "*" cuối vẫn gộp (cố ý)
  assert.equal(CAT.gensetKeyOf("2 0GF"), CAT.gensetKeyOf("20GF")); // zhengdian: dấu cách vẫn gộp
  assert.equal(CAT.gensetKeyOf("XG- 100GF"), CAT.keyOf("XG- 100GF"));
  assert.equal(CAT.gensetKeyOf("CAT C1.5"), CAT.keyOf("CAT C1.5"));
  // Động cơ: keyOf KHÔNG đổi, vẫn gộp mã viết có / không dấu chấm.
  assert.equal(CAT.keyOf("6KTAA25-G31.1"), CAT.keyOf("6KTAA25-G311"));
  assert.equal(CAT.keyOf("WP4.1D100E200"), CAT.keyOf("WP41D100E200"));
  assert.equal(CAT.keyOf("GKW-1.5GF"), CAT.keyOf("GKW-15GF"));
});

test("kangwo-guangdong n110: GKW-1.5GF (1,5 kW, 170F đơn xi lanh) và GKW-15GF (15 kW) là hai tổ máy", () => {
  const a = row("kangwo-guangdong|GKW1.5GF"), b = row("kangwo-guangdong|GKW15GF");
  assert.ok(a && b);
  assert.deepEqual([a.model, a.rows, pow(a)], ["GKW-1.5GF", 1, ["rated 1.875/1.5"]]);
  assert.deepEqual([b.model, b.rows, pow(b)], ["GKW-15GF", 1, ["rated 20/15"]]);
  assert.match(a.uses[0].line, /^\| GKW-1\.5GF \| 1\.5 \| 1\.875 \|.*\| 170F \|/);
  assert.match(b.uses[0].line, /^\| GKW-15GF \| 15 \| 20 \|.*\| L28M \|/);
});

test("excel-power-ningde n112: EP-PE11.25 / EP-PE112.5 / EP-PE1125 ba tổ máy; EP-CU27.5 (50 Hz) / EP-CU275 (60 Hz) hai", () => {
  const e = (k) => [row(`excel-power-ningde|${k}`)?.model, pow(row(`excel-power-ningde|${k}`)), row(`excel-power-ningde|${k}`)?.engines.map((x) => x.model)];
  assert.deepEqual(e("EPPE11.25"), ["EP-PE11.25", ["prime 11.25/9 50", "standby 12/10 50"], ["403D-11G"]]);
  assert.deepEqual(e("EPPE112.5"), ["EP-PE112.5", ["prime 112.5/90 50", "standby 125/100 50"], ["1104D-E44TAG2"]]);
  assert.deepEqual(e("EPPE1125"), ["EP-PE1125", ["prime 1125/900 50", "standby 1237.5/990 50"], ["4008-30TAG3"]]);
  assert.deepEqual(e("EPCU27.5"), ["EP-CU27.5", ["prime 27.5/22 50", "standby 30/24 50"], ["4B3.9-G1"]]);
  assert.deepEqual(e("EPCU275"), ["EP-CU275", ["prime 275/220 60", "standby 303/242 60"], ["6LTAA8.9-G3"]]);
});

test("cặp cố ý gộp giữ nguyên: tecnogen PK36TSX / PK36TSX*, zhengdian 2 0GF / 20GF", () => {
  const t = row("tecnogen|PK36TSX");
  assert.ok(t && new Set(t.uses.map((u) => u.genset)).size === 2, "PK36TSX và PK36TSX* một tổ máy");
  const z = row("zhengdian-zhengzhou|20GF");
  assert.ok(z && z.uses.some((u) => u.genset === "2 0GF") && z.uses.some((u) => u.genset === "20GF"));
});

test("bản chuẩn: doc genset:<NCC> khoá theo gensetKeyOf, cùng tập khoá với danh sách; dupKind tổ máy khác dấu chấm = dau-cham", () => {
  const docs = standardOf(LIST).filter((d) => d.part === "genset");
  const std = docs.flatMap((d) => Object.keys(d.models).map((k) => `${d.supplierId}|${k}`)).sort();
  assert.deepEqual(std, ROWS.map((r) => r.id).sort());
  const ex = docs.find((d) => d.supplierId === "excel-power-ningde").models;
  assert.deepEqual(["EPPE11.25", "EPPE112.5", "EPPE1125"].map((k) => ex[k]?.model), ["EP-PE11.25", "EP-PE112.5", "EP-PE1125"]);
  assert.equal(dupKind(["GKW-1.5GF", "GKW-15GF"], "genset|kangwo-guangdong|GKW15GF"), "dau-cham");
  assert.equal(dupKind(["6KTAA25-G31.1", "6KTAA25-G311"], "engine|6KTAA25G311"), "khac");
  assert.equal(dupKind(["R-C1375D5/S", "R-C1375D5-S"], "genset|other|RC1375D5S"), "khac");
});
