// node --test suppliers/tach-dieu-kien.test.mjs — tach-dieu-kien (Khoa 15/12/2026, C1 của cau-hoi/sua-1742 và C1 / C2 của
// cau-hoi/tach-dieu-kien): một số công suất có một hay nhiều bộ điều kiện (`conds` của GenbidSpecStd.powerOf) thì mục "Thông số
// động cơ" in mỗi bộ một dòng, các phần nối " · "
// (GenbidToMay.condLines). Chỉ chữ hiển thị: nối lại " · " → ", " ra đúng chữ bộ điều kiện cũ (không mất / thêm chữ). Dữ liệu thật:
// volvo-penta + baudouin + tecnogen (NCC bán TAD840GE-B: không có dòng NCC thì bản tin hãng không thành doc; TAD840GE-B 194 kWm, 6M33G2D0/S 633 kWm).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["spec-std.js", "to-may.js"]) await import(pathToFileURL(path.join(HERE, "..", "web", f)).href);
const S = globalThis.GenbidSpecStd, TM = globalThis.GenbidToMay;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const DOCS = standardOf([load("volvo-penta"), load("baudouin"), load("tecnogen")]).filter((d) => d.part === "engine");
const docOf = (key) => DOCS.find((d) => d.key === key);
const mkGroup = (d) => S.groupOf("power", S.makerSplit(d.fields, S.GROUPS.power.fields, new Set(d.makers)).mk, String, null, { part: true });

test("condLines: không bộ nào → null; một hay nhiều bộ (Khoa 15/12/2026 C1) → mỗi bộ một chuỗi, ', ' trong bộ thành ' · '", () => {
  assert.equal(TM.condLines([]), null);
  assert.deepEqual(TM.condLines(["liên tục (prime), 1500 rpm"]), ["liên tục (prime) · 1500 rpm"]);
  assert.equal(TM.condLines(null), null);
  // C2: giữ "công suất net / gross", không rút.
  assert.deepEqual(TM.condLines(["dự phòng (standby), 1800 rpm, 60 Hz, công suất net"]), ["dự phòng (standby) · 1800 rpm · 60 Hz · công suất net"]);
  assert.deepEqual(TM.condLines(["dự phòng (standby), 1500 rpm, 50 Hz, công suất net", "liên tục (prime), 1800 rpm, 60 Hz, công suất net"]),
    ["dự phòng (standby) · 1500 rpm · 50 Hz · công suất net", "liên tục (prime) · 1800 rpm · 60 Hz · công suất net"]);
  // Phần NCC: số NCC từng bộ đi theo bộ; bộ không ghi điều kiện giữ chữ của trang.
  assert.deepEqual(TM.condLines(["1800 rpm (1)", "không ghi điều kiện (2)"]), ["1800 rpm (1)", "không ghi điều kiện (2)"]);
});

test("TAD840GE-B 194 kWm (số Volvo Penta): hai bộ điều kiện → hai dòng, giữ chữ từng bộ", () => {
  const d = docOf("TAD840GEB");
  assert.ok(d && d.makers.includes("volvo-penta"), "TAD840GE-B có số hãng Volvo Penta");
  const v = mkGroup(d).values.find((x) => x.label === "194 kWm");
  assert.deepEqual(TM.condLines(v.conds.map((c) => c.label).filter(Boolean)),
    ["dự phòng (standby) · 1500 rpm · 50 Hz · công suất net", "liên tục (prime) · 1800 rpm · 60 Hz · công suất net"]);
});

test("mọi số công suất (phần hãng, phần NCC, bản đầy đủ) của hai hãng: tách không mất / thêm chữ, mỗi bộ đúng một dòng", () => {
  let n = 0;
  for (const d of DOCS) {
    const groups = [S.groupOf("power", d.fields, String)];
    if (d.makers?.length) {
      const sp = S.makerSplit(d.fields, S.GROUPS.power.fields, new Set(d.makers));
      if (Object.keys(sp.mk).length) groups.push(S.groupOf("power", sp.mk, String, null, { part: true }));
      if (Object.keys(sp.ncc).length) groups.push(S.groupOf("power", sp.ncc, String, null, { part: true }));
    }
    for (const g of groups.filter(Boolean)) for (const v of g.values) {
      const xs = (v.conds || []).map((c) => c.label).filter(Boolean), ls = TM.condLines(xs);
      if (!xs.length) { assert.equal(ls, null); continue; }
      n++;
      assert.equal(ls.length, xs.length);
      assert.deepEqual(ls.map((l) => l.split(" · ").join(", ")), xs, `${d.key} ${v.label}`);
      for (const l of ls) assert.ok(!l.includes(", "), `${d.key} ${v.label}: ${l}`);
    }
  }
  assert.ok(n >= 3, `số ô có điều kiện: ${n}`);
});
