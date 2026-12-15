// node --test suppliers/so-hang-tiep-c.test.mjs — so-hang-tiep C (điều phối 15/12/2026): fact của bảng nhiều model / trang series của
// hãng mà modelFacts (Gợi ý cấu hình) đã gắn cho model vào bản chuẩn với cờ hãng và `ext` (makerFactUses): Yuchai bảng ngang
// ("| Model | YCMK10350-G30 | …" + hàng bí danh "(YC6MK350-D30)"), Weichai bảng dòng máy ("| Engine Model | Displacement (L) | …"),
// Baudouin trang series ("6M21 - Baudouin PowerKit": "| Cylinders: 6"). perkins-wuxi, hanma-tech, jichai, quanchai: để riêng.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf, FACT_SKIP } from "./spec-standard.mjs";
import { noExt, engineStd } from "./std-engine.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const flat = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");
const srcHas = (id, n, s) => flat(fs.readFileSync(path.join(HERE, "sources", id, `${n}.md`), "utf8")).includes(flat(s));
const mk = (d, fid, id) => (d.fields[fid] || []).filter((it) => it.maker && (it.ids || []).includes(id));
const docOf = (docs, key) => docs.find((d) => d.id === `engine:${key}`);

test("Yuchai bảng ngang n1008: YC6MK420L-D20 — 6 xi lanh, 123×145, 10.34 L, cờ hãng + ext", () => {
  // Doc chỉ có khi NCC chào model; fact bảng ngang gắn theo khoá danh mục của các NCC này.
  const docs = standardOf([load("yuchai"), load("astra-fuan"), load("aoke-yangzhou")]);
  for (const key of ["YC6MK420LD20"]) {
    const d = docOf(docs, key);
    assert.ok(d && d.makers.includes("yuchai"), key);
    for (const f of ["cylinders", "bore_stroke", "displacement"]) {
      const it = mk(d, f, "yuchai");
      assert.equal(it.length, 1, `${key} ${f}`);
      if (key === "YC6MK420LD20") assert.ok(it[0].ext.includes("yuchai"), `${key} ${f}: ext`);
    }
  }
  const d = docOf(docs, "YC6MK420LD20");
  assert.deepEqual([mk(d, "cylinders", "yuchai")[0].value, mk(d, "bore_stroke", "yuchai")[0].value, mk(d, "displacement", "yuchai")[0].value], [6, "123 × 145", 10.34]);
  // Ô nguồn: hàng "Cylinder quantity - bore/stroke (mm) | … | 6-123×145 | …" của bảng ngang n1008.
  assert.ok(srcHas("yuchai", 1008, "| Cylinder quantity - bore/stroke (mm) | 6-123×145"));
});

test("Baudouin trang series n114 (6M21): 6M21G440/5 — 6 xi lanh, 127x165, 12.54 L; Weichai bảng dòng máy n1001: 20M33G2500/5 65.4 L", () => {
  const docs = standardOf([load("baudouin"), load("weichai-power"), load("depco-power"), load("powerpack")]);
  const b = docOf(docs, "6M21G440/5");
  assert.deepEqual(mk(b, "cylinders", "baudouin").map((it) => it.value), [6]);
  assert.deepEqual(mk(b, "bore_stroke", "baudouin").map((it) => it.value), ["127 × 165"]);
  assert.deepEqual(mk(b, "displacement", "baudouin").map((it) => it.value), [12.54]);
  assert.ok(srcHas("baudouin", 114, "Cylinders: 6") && srcHas("baudouin", 114, "Total Displacement (L): 12.54"));
  const w = docOf(docs, "20M33G2500/5");
  assert.ok(mk(w, "displacement", "weichai-power").some((it) => it.value === 65.4 && it.ext.includes("weichai-power")));
  assert.ok(srcHas("weichai-power", 1001, "| 20M33G2500/5 | 65.4 | 4 |"));
});

test("NCC để riêng (bảng chữ đôi / lệch cột): perkins-wuxi, hanma-tech, jichai, quanchai không góp số qua bộ đọc này", () => {
  assert.deepEqual([...FACT_SKIP].sort(), ["hanma-tech", "jichai", "perkins-wuxi", "quanchai"]);
  for (const id of FACT_SKIP) {
    const docs = standardOf([load(id)]).filter((d) => d.part === "engine");
    for (const d of docs) for (const items of Object.values(d.fields)) for (const it of items) assert.ok(!(it.ext || []).includes(id) || it.rules?.includes?.("to-hang-cong-suat") || (d.fields.power_kwm || []).includes(it), `${id} ${d.key}`);
  }
});

test("Gợi ý cấu hình: noExt bỏ id Yuchai và cờ maker chỉ nhờ ext — engineStd không thấy số hãng mới", () => {
  const d = docOf(standardOf([load("yuchai"), load("astra-fuan"), load("aoke-yangzhou")]), "YC6MK420LD20");
  const disp = d.fields.displacement.find((it) => it.value === 10.34);
  assert.ok(disp.ext.includes("yuchai") && disp.extMaker);
  const bot = noExt(d.fields.displacement).find((it) => it.value === 10.34);
  assert.ok(!bot.ids.includes("yuchai") && bot.maker === undefined);
  assert.ok(!(engineStd(d.fields).disp || []).some((it) => (it.ids || []).includes("yuchai")));
});
