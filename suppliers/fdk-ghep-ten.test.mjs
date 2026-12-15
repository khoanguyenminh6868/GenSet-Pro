// node --test suppliers/fdk-ghep-ten.test.mjs — fdk-ghep-ten (Khoa duyệt 13/12/2026; nhánh dieu-phoi nghiem-thu/pdf-dot-1a-tiep.md câu 1, 2,
// nghiem-thu/soat-1641.md câu a): (b) tờ "FDK-CG250/H1" và dòng web "CG250-H1" là MỘT tổ máy khi bỏ "FDK-", "/" là "-" ra cùng chữ + số
// VÀ cùng động cơ (web/catalog.js fdkSetNames); tờ 2021 ↔ 2026 cùng tổ máy + động cơ lấy bản 2026 (suppliers/sheet-datasheets.mjs, 22 tờ);
// (c) winco n1003 VANGUARD 3564 xăng (WINCO_GASOLINE), Honda GC160 trống.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "conversions.js")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const S = sup("fdk-energy");
const notes = [], recs = C.fromSupplier(JSON.parse(JSON.stringify(S)), notes);
const at = (n, kind = "engine") => recs.find((o) => o.n === n && o.kind === kind);
const N2026 = [1020, 1021, 1022, 1027, 1035, 1037, 1038, 1050, 1051, 1052, 1059, 1067, 1072, 1073, 1075, 1076, 1116, 1117, 1118, 1119, 1120, 1122];

test("tờ FDK-CG500E/H1 (QSX15-G6) mang tên web CG500E-H1, tên in trên tờ giữ ở sheetGenset; cả bản ghi đầu phát", () => {
  const e = at(1023), a = at(1023, "alternator");
  assert.equal(e.title, "Datasheet: FDK-CG500E/H1");
  assert.deepEqual([e.genset, e.sheetGenset, e.model], ["CG500E-H1", "FDK-CG500E/H1", "QSX15-G6"]);
  assert.deepEqual([a.genset, a.sheetGenset], ["CG500E-H1", "FDK-CG500E/H1"]);
  assert.ok(recs.some((o) => !/^Datasheet:/.test(o.title) && o.kind === "engine" && o.genset === "CG500E-H1" && o.model === "QSX15-G6"));
  // web viết "/" ("CG825E/H1 CONTACT"): giữ đúng chữ web
  assert.equal(at(1028).genset, "CG825E/H1");
});

test("khác động cơ thì không ghép (FDK-CG550/H1 QSX15-G8 ↔ web CG550-H1 KTA19-G4); không có tên web thì giữ tên tờ", () => {
  assert.equal(at(1320).genset, "FDK-CG550/H1");
  assert.equal(at(1320).sheetGenset, undefined);
  assert.equal(at(1024).genset, "CG550-H1"); // tờ KTA19-G4 cùng tên thì ghép
  assert.ok(notes.some((x) => x.n === 1320 && /khác động cơ, không ghép/.test(x.reason)));
  assert.equal(at(1001).genset, "FDK-CD28/H1"); // web không có CD28/H1
  // bảng tờ cũ "Datasheet: Download" (n1026) không phải dòng web
  assert.equal(at(1321).genset, "FDK-CG700/H1");
});

test("luật chỉ cho fdk-energy: NCC khác có tờ 'FDK-…' không đổi; hai tên web cùng chữ thì không ghép", () => {
  const t = (n, title, rows) => ({ n, title, header: [], rows });
  const base = S.specTables.find((x) => x.n === 1023), web = S.specTables.find((x) => x.n === 103);
  const two = { ...web, rows: [...(web.rows || []), "| CG500E/H1 CONTACT | 500KVA/ 400KW | 450KVA/ 360KW | QSX15-G6 | Cummins (USA) | Stamford S4L1D-G41 | Click Here | Download"] };
  const s2 = { ...S, specTables: [two, t(1023, base.title, base.rows)], sources: S.sources.filter((x) => x.n === 103 || x.n === 1023) };
  const n2 = [], r2 = C.fromSupplier(s2, n2);
  assert.equal(r2.find((o) => o.n === 1023 && o.kind === "engine").genset, "FDK-CG500E/H1");
  assert.ok(n2.some((x) => /hai tên web cùng chữ/.test(x.reason)));
  const other = { ...s2, id: "khac-ncc", specTables: [web, t(1023, base.title, base.rows)] };
  assert.ok(!C.fromSupplier(other, []).some((o) => o.sheetGenset));
});

test("22 tờ 2026 của cặp 2021 ↔ 2026 nạp đúng n cũ của URL 2026; bản 2021 và bản fudiankang (CC250) không nạp", () => {
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "fdk-energy.json"), "utf8"));
  for (const n of N2026) {
    const t = ds.find((x) => x.n === n), c = S.specTables.find((x) => x.n === n);
    assert.match(t.url, /^https:\/\/fdkenergy\.com\/wp-content\/uploads\/2026\//, `n${n}`);
    assert.match(t.title, /^Datasheet: FDK-\S+$/);
    assert.deepEqual([c.title, c.rows], [t.title, t.rows]);
    const o = C.sheetPick("fdk-energy", t.rows);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
    const src = fs.readFileSync(path.join(ROOT, "sources", "fdk-energy", `${n}.md`), "utf8");
    assert.ok(src.startsWith(`URL: ${t.url}\n`));
    for (const l of t.rows) assert.ok(src.includes(l), `n${n}: ${l}`);
  }
  assert.ok(!ds.some((x) => /uploads\/2021\/07\/(CG250-H1-QSL9-G2|CC1250-H1-KTA38-G9|M750-H1-S6R2-PTA-C)\.pdf$/.test(x.url || "")));
  assert.equal(ds.find((x) => x.url === "https://www.fudiankang.com/cdn/shop/files/CC250-H1_NT855GA.pdf").title, "Datasheet: Download");
});

test("winco n1003 (VANGUARD 3564) xăng mức K; Honda GC160 n1001 / n1002 xăng mức K (Khoa duyệt 15/12/2026, sua-ncc-1512 mục 4)", () => {
  const W = sup("winco"), wr = C.fromSupplier(W, []);
  const v = wr.filter((o) => o.n === 1003);
  assert.ok(v.length && v.every((o) => o.fuel === "gasoline" && o.fuelFrom === "K"));
  const gc = wr.filter((o) => o.n === 1001 || o.n === 1002);
  assert.equal(gc.length, 2);
  assert.ok(gc.every((o) => o.model === "GC160" && o.fuel === "gasoline" && o.fuelFrom === "K" && /Khoa 15\/12\/2026.*GC160/.test(o.fuelWhy)));
  const W3 = { ...W, specTables: W.specTables.map((t) => (t.n === 1001 ? { ...t, rows: t.rows.map((l) => (l === "| ENGINE MODEL | GC160 OHC" ? "| ENGINE MODEL | GC160 X" : l)) } : t)) };
  assert.ok(C.fromSupplier(W3, []).filter((o) => o.n === 1001).every((o) => !o.fuel));
  // đổi chữ dòng ENGINE MODEL thì hết hiệu lực
  const W2 = { ...W, specTables: W.specTables.map((t) => (t.n === 1003 ? { ...t, rows: t.rows.map((l) => (l === "| ENGINE MODEL | VANGUARD 3564" ? "| ENGINE MODEL | VANGUARD 3564 X" : l)) } : t)) };
  assert.ok(C.fromSupplier(W2, []).filter((o) => o.n === 1003).every((o) => !o.fuel));
});
