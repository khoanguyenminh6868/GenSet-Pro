// node --test suppliers/catalog-cgm.test.mjs — catalog "2026-catalogo-industrial" của cgm-italia (catalog-cgm.mjs, n5001):
// dấu nhận riêng (không nhận chữ của NCC khác), dòng số liệu = dòng ngay sau dòng model, ô chép y chữ in (dấu phẩy thập phân),
// bản ghi n5001 đọc đúng ô. Dòng lấy nguyên văn từ chữ PDF (pdftotext -table, nhánh pdf-dot-1b/tai), lưu ở sources/cgm-italia/5001.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { markMissing, readCgm, rowOf, HEADER, HEADER_HEAD } from "./catalog-cgm.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const SRC = fs.readFileSync(path.join(ROOT, "sources", "cgm-italia", "5001.md"), "utf8");
const CUT = "--- Toàn bộ chữ của PDF ---\n";
const TEXT = SRC.slice(SRC.indexOf(CUT) + CUT.length);

test("dấu nhận: chữ đã lưu khớp; đổi một dòng đầu / bỏ một trang thì không đọc", () => {
  assert.equal(markMissing(TEXT), null);
  assert.match(markMissing(TEXT.replace("1500 RPM", "1800 RPM")), /4 dòng đầu/);
  assert.match(markMissing(TEXT.replace("\n| 10 | 11\n", "\n")), /10 \| 11/);
});

test("dấu nhận: không nhận chữ nguồn của NCC nào khác", () => {
  const dir = path.join(ROOT, "sources");
  let n = 0;
  for (const id of fs.readdirSync(dir)) {
    if (id === "cgm-italia") continue;
    for (const f of fs.readdirSync(path.join(dir, id)).filter((f) => f.endsWith(".md"))) {
      const t = fs.readFileSync(path.join(dir, id, f), "utf8"), at = t.indexOf(CUT);
      assert.notEqual(markMissing(at >= 0 ? t.slice(at + CUT.length) : t), null, `${id}/${f}`);
      n++;
    }
  }
  assert.ok(n > 1000);
});

test("dòng model + dòng số liệu ngay sau nó; model cột phải chen cuối dòng số liệu", () => {
  const t = [
    "| 10P | 10 | 8 | 11 | 8,8 | 403A-11G",
    "| M | 0 | 2 | 55 | B20 | 360 | 1400x700x1400 | C20 | 440 | 1580x735x1105 | 68 | QM45 | QA60 | 30F | 30 | 24 | 33 | 26,4 | S8000 AM1",
    "| E | 0 | 5,4 | 100 | B50 | 690 | 1650x850x1600 | C30 | 865 | 1800x885x1335 | 69 | QM45 | QA60",
    "| STAGE V | v100F | 100 | 80 | 100 | 80 | F36ETVP03.A94",
    "| E | 5 | 17,6 | 400 | B100 | 1.475 | 2100x1000x1800 | C100+ | 1.725 | 2800x1150x1785 | 69 | QM100A | QA100A",
    "| v225B | 225 | 180 | 250 | 200 | 6M13G6D5/S",
    "| E | 5",
    "| E | 0 | 23 | 250 | B200 | 1.665 | 2400x1100x2000 | C200 | 1.995 | 3200x1135x2100 | 69 | QM200 | QA200 | v300B | 313 | 250,4 | 350 | 280 | 6M16G2D5/S",
    "| 14 | 15",
  ].join("\n");
  const { models, dropped } = readCgm(t);
  assert.deepEqual(models.map((m) => m.model), ["10P", "30F", "v100F", "v225B"]);
  assert.equal(rowOf(models[0]), "| 10P | 10 | 8 | 11 | 8,8 | 403A-11G | M | 0 | 2 | 55 | B20 | 360 | 1400x700x1400 | C20 | 440 | 1580x735x1105 | 68 | QM45 | QA60");
  assert.equal(rowOf(models[1]), "| 30F | 30 | 24 | 33 | 26,4 | S8000 AM1 | E | 0 | 5,4 | 100 | B50 | 690 | 1650x850x1600 | C30 | 865 | 1800x885x1335 | 69 | QM45 | QA60");
  assert.equal(models[2].data[5], "1.475");
  assert.equal(rowOf(models[3]), "| v225B | 225 | 180 | 250 | 200 | 6M13G6D5/S");
  assert.ok(dropped.some((d) => /v225B/.test(d.why) && d.line === "| E | 5"));
  // "v300B" in 313 kVA (cùng số của v313B): số trong tên ≠ prime, bỏ.
  assert.ok(dropped.some((d) => /v300B ≠ prime 313/.test(d.why)));
});

test("chữ đã lưu: 297 model, mọi dòng nạp n5001 có trong chữ PDF", () => {
  const { models } = readCgm(TEXT);
  assert.equal(models.length, 297);
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "cgm-italia.json"), "utf8"));
  const t = rec.specTables.filter((x) => x.n === 5001), all = new Set(models.map(rowOf));
  assert.deepEqual(t.map((x) => x.header[0]), [HEADER, HEADER_HEAD]);
  assert.equal(t.flatMap((x) => x.rows).length, 13);
  for (const r of t.flatMap((x) => x.rows)) assert.ok(all.has(r), r);
});

test("bản ghi n5001: số dấu phẩy đọc đúng, ô đúng cột", () => {
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "cgm-italia.json"), "utf8"));
  const out = C.fromSupplier(rec).filter((o) => o.n === 5001);
  const by = new Map(out.map((o) => [o.genset, o]));
  assert.equal(out.length, 13);
  assert.equal(by.get("1140CU").model, "KTA38-G9");
  assert.deepEqual(by.get("1140CU").power.standby, { kVA: 1254, kW: 1003.2 });
  assert.deepEqual(by.get("v10P").power.standby, { kVA: 11, kW: 8.8 });
  assert.deepEqual(by.get("v280HY").specs.map((s) => `${s.key}=${s.value}`).sort(), ["fuel75=42,8", "noise=69"]);
  // "1.135" kg (dấu chấm hàng nghìn) không đọc thành 1,135 kg: khối lượng không ra bản ghi.
  assert.ok(out.every((o) => !(o.specs || []).some((s) => s.key === "weight")));
  assert.equal(by.get("v225B").model, "6M13G6D5/S");
  // Mã in sai sửa theo dòng web cùng tổ máy (CGM_CATALOG_SUA, Khoa 13/12/2026); chữ in gốc vẫn ở dòng.
  for (const [g, printed, web] of [["e80F", "N45TE1P", "N45TE1P.S550"], ["e100F", "N45TE2P", "NEF45TE2P.S550"], ["30B", "4M6G6D0/S", "4M06G6D0/S"]]) {
    assert.equal(by.get(g).model, web, g);
    assert.ok(by.get(g).line.includes(` ${printed} `), g);
    const w = C.fromSupplier(rec).find((o) => o.n === 101 && o.genset === g && o.kind === "engine");
    assert.equal(C.keyOf(w.model), C.keyOf(web), g);
  }
  // "QKS60G23" giữ như in (nghi in sai, không sửa).
  assert.equal(by.get("2500CU").model, "QKS60G23");
});
