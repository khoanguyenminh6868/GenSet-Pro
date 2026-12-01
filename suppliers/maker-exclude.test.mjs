// node --test suppliers/maker-exclude.test.mjs — ngoại lệ TƯỜNG MINH của cờ `maker` (MAKER_EXCLUDE trong spec-standard.mjs,
// Khoa 01/12/2026, soát độc lập PR #1289): nguồn của NCC vai hãng nhưng trang là của thứ khác không tính vào cờ.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAKER_EXCLUDE, markMaker, standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const flat = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");

test("mỗi mục MAKER_EXCLUDE có lý do, nguồn có thật và dòng trích nguyên văn nằm trong nguồn", () => {
  assert.ok(MAKER_EXCLUDE.length >= 3);
  const seen = new Set();
  for (const x of MAKER_EXCLUDE) {
    const key = `${x.id}#${x.n}#${x.part}`;
    assert.ok(!seen.has(key), `${key}: trùng`);
    seen.add(key);
    assert.ok(x.why && x.why.length > 20 && x.quote && x.rows && x.part, `${key}: thiếu lý do / dòng / loại doc`);
    const file = path.join(HERE, "sources", x.id, `${x.n}.md`);
    assert.ok(fs.existsSync(file), `${key}: không có ${file}`);
    assert.ok(flat(fs.readFileSync(file, "utf8")).includes(flat(x.quote)), `${key}: dòng trích không nằm nguyên văn trong nguồn`);
    const rec = JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${x.id}.json`), "utf8"));
    assert.ok(/_maker$/.test(rec.role), `${key}: NCC không phải vai hãng (${rec.role}), mục loại trừ vô nghĩa`);
  }
});

test("markMaker: nguồn bị loại (`_mk`) không tính vào cờ, giá trị còn nguồn khác vẫn có cờ; `_mk` không lọt ra bản ghi", () => {
  const byId = new Map([["h", { id: "h", role: "engine_maker" }], ["g", { id: "g", role: "genset_oem" }]]);
  const e = { make: "" };
  const f = { a: [{ ids: ["h"], _mk: [] }, { ids: ["h"], _mk: ["h"] }, { ids: ["h", "g"], _mk: ["g"] }, { ids: ["h"] }, { ids: ["g"], _mk: ["g"] }] };
  markMaker(f, "engine", e, byId);
  assert.deepEqual(f.a.map((x) => !!x.maker), [false, true, false, true, false]);
  assert.ok(f.a.every((x) => !("_mk" in x)));
});

test("standardOf: giá trị chỉ đọc từ nguồn bị loại không có cờ; giá trị của nguồn khác cùng NCC vẫn có cờ", () => {
  const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
  const docs = new Map(standardOf([load("shengdong-dongying"), load("cameo-power")], { oneSource: [], ctlFeatures: { byModel: new Map() } }).map((d) => [d.id, d]));
  const makerOf = (id) => Object.entries(docs.get(id)?.fields || {}).flatMap(([f, items]) => items.filter((i) => i.maker).map((i) => `${f}`));
  const idsOf = (id) => Object.values(docs.get(id).fields).flat().flatMap((i) => i.ids || []);
  // Nguồn bị loại: các giá trị vẫn có (ids) nhưng không có cờ.
  for (const id of ["engine:1FC64556", "engine:1FC64576", "engine:JFG7006/6300", "engine:D2203", "engine:D3300", "engine:WP23D33E20"]) {
    assert.ok(docs.has(id), `${id}: mất doc`);
    assert.ok(idsOf(id).length > 0, `${id}: mất ids`);
    assert.deepEqual(makerOf(id), [], `${id}: còn cờ maker`);
  }
  // Máy nhỏ của chính cameo (nguồn khác, không bị loại): vẫn có cờ.
  assert.ok(makerOf("engine:CP190F").length > 0, "engine:CP190F mất cờ");
  for (const d of docs.values()) assert.ok(!JSON.stringify(d).includes("_mk"), `${d.id}: lọt _mk`);
});
