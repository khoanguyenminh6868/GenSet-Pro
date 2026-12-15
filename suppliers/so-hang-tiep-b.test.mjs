// node --test suppliers/so-hang-tiep-b.test.mjs — so-hang-tiep B (điều phối 15/12/2026; luật Khoa "động cơ của chính NCC đó sản xuất thì
// là số của hãng"): 5 động cơ Mitsubishi của brochure n7001 (S6U-PTA, S6U2-PTA, S8U-PTA, S12U-PTA, S16U-PTA) — model chưa rõ hãng, số
// tới bản chuẩn qua brochure (không qua e.uses) — nay có `makers` = mitsubishi-engines (OWN_ENGINE theo `models`, câu trích nguyên văn).
// Baudouin 12M33G14N0/6 giữ nguyên (không thêm căn cứ).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf, OWN_ENGINE } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const MODELS = ["S6UPTA", "S6U2PTA", "S8UPTA", "S12UPTA", "S16UPTA"];

test("OWN_ENGINE mitsubishi-engines n7001: mỗi model một dòng nguyên văn của brochure, dòng mở bằng đúng mã của model", () => {
  const x = OWN_ENGINE.find((o) => o.id === "mitsubishi-engines");
  assert.deepEqual(x.models, MODELS);
  const lines = fs.readFileSync(path.join(HERE, "sources", "mitsubishi-engines", "7001.md"), "utf8").split(/\r?\n/);
  assert.ok(lines.some((l) => l.includes(x.quote)));
  assert.equal(x.rows.length, MODELS.length);
  x.rows.forEach((r, i) => {
    assert.ok(lines.includes(r), `dòng không nguyên văn: ${r}`);
    assert.equal(C.keyOf(r.split(/\s+/)[0]), MODELS[i]);
  });
  // Mọi mục OWN_ENGINE có `models` đều có `rows` đủ một dòng mỗi model.
  for (const o of OWN_ENGINE.filter((y) => y.models)) assert.equal(o.rows?.length, o.models.length, o.id);
});

test("5 động cơ Mitsubishi: makers = mitsubishi-engines; số brochure là số của hãng; số mhiet (NCC tổ máy) không thành số hãng", () => {
  const docs = standardOf([load("mitsubishi-engines"), load("mhiet")]).filter((d) => d.part === "engine");
  for (const k of MODELS) {
    const d = docs.find((y) => y.key === k);
    assert.ok(d, k);
    assert.equal(d.make, null, `${k}: model chưa rõ hãng`);
    assert.deepEqual(d.makers, ["mitsubishi-engines"], k);
    assert.ok(d.makerKeys.includes("engPower"), k);
    const p = (d.fields.power_kwm || []).filter((it) => it.maker && it.ids.includes("mitsubishi-engines"));
    assert.ok(p.length >= 2 && p.every((it) => it.src.supplierId === "mitsubishi-engines" && it.src.n === 7001), k);
    for (const items of Object.values(d.fields)) for (const it of items) if ((it.ids || []).includes("mhiet")) assert.ok(!it.maker || (it.ids || []).includes("mitsubishi-engines"), `${k}: mục chỉ của mhiet mang cờ hãng`);
  }
});

test("Baudouin 12M33G14N0/6 giữ nguyên: không có makers baudouin (chưa có căn cứ tự sản xuất)", () => {
  assert.ok(!OWN_ENGINE.some((o) => o.id === "baudouin"));
});
