// node --test suppliers/catalog-r300.test.mjs — R300, R301, R302, R304 (soát Codex nhóm E, 09/12/2026): web/catalog.js.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog;
const sup = (rows, title = "t") => ({ id: "x", country: "CN", status: "verified", specTables: [{ n: 1, title, header: [], rows }] });

test("R300: kích từ AREP là giá trị kích từ", () => {
  const k = CAT.specKey("Excitation system");
  assert.ok(CAT.SPEC[k].ok.test("AREP"));
  assert.ok(CAT.SPEC[k].ok.test("Shunt"));
});

test("R301: nhãn công suất kết thúc bằng đơn vị không ngoặc ('Prime power kVA | 250') vẫn cho công suất", () => {
  const recs = CAT.fromSupplier(sup(["| Model: | AB1000E | AB1000E", "| Prime power kVA | 250 | 250", "| Engine Model | ZX620 | ZX620"]));
  assert.ok(recs.some((o) => o.power?.prime?.kVA === 250), JSON.stringify(recs.map((o) => o.power)));
});

test("R302: '250 Hz' không phải 50 Hz", () => {
  const H = "| Model | Prime kVA | Prime kW | Engine | Alternator";
  const freq = (last) => CAT.fromSupplier({ id: "x", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [`${H} | ${last}`], rows: ["| a-1 | 20 | 16 | 404A-22G1 | UCI224D | ●"] }] }).find((o) => o.kind === "engine")?.freq ?? null;
  assert.equal(freq("250 Hz"), null);
  assert.equal(freq("50 Hz"), 50);
});

test("R302: '400V,50Hz' (không dấu cách sau dấu phẩy) vẫn là 50 Hz", () => {
  const H = "| Model | Prime kVA | Prime kW | Engine | Alternator";
  const r = CAT.fromSupplier({ id: "x", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [`${H} | 400V,50Hz`], rows: ["| a-1 | 20 | 16 | 404A-22G1 | UCI224D | ●"] }] });
  assert.equal(r.find((o) => o.kind === "engine")?.freq, 50);
});

test("soát #1456: sanq-power n116 (power pack) đọc 60 Hz; mwm n1028 'TCG 2032' để trống công suất", async () => {
  const fs = await import("node:fs");
  const read = (id, n) => { const s = JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8")); return { ...s, specTables: s.specTables.filter((t) => t.n === n) }; };
  const sanq = CAT.fromSupplier(read("sanq-power", 116));
  assert.ok(sanq.length >= 10 && sanq.every((o) => o.freq === 60), JSON.stringify(sanq.map((o) => o.freq)));
  const mwm = CAT.fromSupplier(read("mwm", 1028)).filter((o) => o.model === "TCG 2032");
  assert.ok(mwm.length >= 1 && mwm.every((o) => !o.power), JSON.stringify(mwm.map((o) => o.power)));
});

test("R304: controllersIn không ném lỗi với chữ 'InteliLiteX controller' / 'InteliGenius control module'", () => {
  for (const s of ["InteliLiteX controller", "InteliGenius control module", "InteliLite NT"]) assert.doesNotThrow(() => CAT.controllersIn(s), s);
});
