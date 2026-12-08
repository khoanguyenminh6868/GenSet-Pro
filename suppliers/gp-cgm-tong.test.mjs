// node --test suppliers/gp-cgm-tong.test.mjs — bảng tổng ≠ tờ riêng của green-power / cgm-italia + ba mã Hyundai (GP_CGM_TONG của web/catalog.js,
// Khoa 08/12/2026 qua điều phối). Đọc cn/ thật: mã động cơ theo tờ riêng, xi lanh / dung tích để trống khi lệch (cn/ không có tờ hãng của các mã này),
// công suất theo tờ riêng; nguồn đổi chữ thì ngoại lệ tự hết hiệu lực.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const GP = load("green-power-generators"), CGM = load("cgm-italia");
const gp = C.fromSupplier(GP, []).filter((r) => r.kind === "engine"), cgm = C.fromSupplier(CGM, []).filter((r) => r.kind === "engine");
const spec = (r, k) => (r.specs.find((x) => x.key === k) || {}).value;
const one = (list, n, pred) => { const r = list.filter((x) => x.n === n && pred(x)); assert.equal(r.length, 1, `n${n}: ${r.length} bản ghi`); return r[0]; };
const gsetOf = (g) => (x) => C.keyOf(x.genset || "") === C.keyOf(g);

test("mã động cơ của dòng bảng tổng theo tờ riêng", () => {
  assert.equal(one(gp, 108, gsetOf("GP220 A/H")).model, "DP054CC");
  assert.equal(one(gp, 108, gsetOf("GP250 A/H")).model, "DP086CB");
  assert.equal(one(gp, 108, gsetOf("GP610 A/H")).model, "DP158CC");
  assert.equal(one(gp, 108, gsetOf("GP700 A/H")).model, "DP158CD");
  assert.equal(one(gp, 115, gsetOf("GP2800 A/M")).model, "S16R2-PTAW2-E");
  assert.equal(one(cgm, 101, gsetOf("600B")).model, "6M33G660/5");
  assert.equal(one(cgm, 101, gsetOf("1500CU")).model, "QSK50-G4");
  // dòng bảng tổng cgm không có tổ máy (khớp theo mã): cũng đổi
  assert.ok(cgm.some((r) => r.n === 101 && r.model === "4006-23TA2A" && /^\| 750P /.test(r.line)));
  assert.ok(!cgm.some((r) => r.n === 101 && r.model === "2806A-E18TTAG5" && /^\| 750P /.test(r.line)));
});

test("xi lanh / dung tích lệch giữa bảng tổng và tờ riêng: để trống cả hai bên", () => {
  for (const g of ["GP220 A/H", "GP250 A/H", "GP440 A/H", "GP505 A/H", "GP610 A/H", "GP630 A/H", "GP700 A/H"]) assert.equal(spec(one(gp, 108, gsetOf(g)), "cyl"), undefined, g);
  assert.equal(spec(one(gp, 115, gsetOf("GP2800 A/M")), "cyl"), undefined);
  for (const [n, g] of [[1032, "GP220 A/H"], [1033, "GP250 A/H"], [1039, "GP440 A/H"], [1040, "GP505 A/H"], [1042, "GP610 A/H"], [1043, "GP630 A/H"], [1044, "GP700 A/H"], [1063, "GP2800 A/M"], [1109, "GP560 A/S"]]) assert.equal(spec(one(gp, n, gsetOf(g)), "cyl"), undefined, `${n} ${g}`);
  assert.equal(spec(one(cgm, 1061, gsetOf("600B")), "cyl"), "6"); // 6M33G660/5: tờ họ 6M33 ghi 6 xi lanh cho cả họ (Khoa 08/12/2026: giữ 6)
  // 800B 12M26G900/5: tờ hãng Baudouin (sources/baudouin/1015.md) ghi đúng mã, 12 xi lanh, 31,8 L → giữ số của tờ riêng (điều phối 08/12/2026)
  assert.equal(spec(one(cgm, 1066, gsetOf("800B")), "cyl"), "12");
  assert.equal(spec(one(cgm, 1066, gsetOf("800B")), "disp"), "31800 cc");
  assert.equal(spec(one(gp, 1103, gsetOf("GP280 A/S")), "cyl"), "5"); // DC09 072A 0211 = DC09 072A của tờ Scania, 5 xi lanh (Khoa 08/12/2026: giữ 5)
  // DP158CC / DP158CD / DP086CB: bỏ cả dung tích của tờ (không fixspec)
  for (const [n, g] of [[1033, "GP250 A/H"], [1042, "GP610 A/H"], [1043, "GP630 A/H"], [1044, "GP700 A/H"]]) assert.equal(spec(one(gp, n, gsetOf(g)), "disp"), undefined, `${n} ${g}`);
  // số của tờ không lệch thì giữ: GP220 A/H dung tích 5018 cc của DP054CC
  assert.equal(spec(one(gp, 1032, gsetOf("GP220 A/H")), "disp"), "5018 cc");
});

test("công suất theo tờ riêng: số của bảng tổng bỏ, số của tờ giữ", () => {
  const sheet = (n, g) => one(gp, n, gsetOf(g)).power;
  assert.equal(sheet(1198, "GP2310 A/M").prime.kVA, 2080);
  assert.equal(sheet(1198, "GP2310 A/M").standby.kVA, 2250);
  assert.equal(one(gp, 115, gsetOf("GP2310 A/M")).power, null); // bảng tổng chỉ ghi kVA 2100 / 2310
  assert.equal(one(gp, 117, gsetOf("GP50 A/K-SV")).power.standby, undefined);
  assert.equal(one(cgm, 101, gsetOf("140CU")).power.standby?.kW, undefined);
  assert.equal(one(cgm, 101, gsetOf("140CU")).power.standby?.kVA, 154); // kVA của bảng tổng khớp, giữ
  assert.equal(one(cgm, 1042, gsetOf("140CU")).power.standby.kW, 119);
  const p45 = cgm.filter((r) => /^\| 45P /.test(r.line || "") && [101, 1001].includes(r.n));
  assert.equal(p45.length, 2);
  for (const r of p45) assert.equal(r.power.standby?.kW, undefined);
  assert.equal(one(cgm, 1007, gsetOf("45P")).power.standby.kW, 39.3);
});

test("nguồn đổi chữ thì ngoại lệ không áp (đọc như trước)", () => {
  const s = JSON.parse(JSON.stringify(GP));
  const t = s.specTables.find((x) => x.n === 108);
  const i = t.rows.findIndex((l) => l.startsWith("| GP220 A/H |"));
  t.rows[i] = t.rows[i].replace("P086TI", "P086TI-X");
  const r = C.fromSupplier(s, []).filter((x) => x.n === 108 && x.kind === "engine" && C.keyOf(x.genset || "") === C.keyOf("GP220 A/H"));
  assert.equal(r.length, 1);
  assert.equal(r[0].model, "P086TI-X");
  assert.equal(spec(r[0], "cyl"), "6");
});
