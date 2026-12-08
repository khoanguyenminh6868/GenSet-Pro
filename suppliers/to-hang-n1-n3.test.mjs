// node --test suppliers/to-hang-n1-n3.test.mjs — ba điểm nhỏ của soát #1361 (nghiem-thu/soat-1361.md, nhánh dieu-phoi; điều phối 08/12/2026):
// N1 cặp bore × stroke ghép từ hai dòng mang đơn vị mm; N2 gfe-power n1038 bỏ số pha đầu phát S1L2-R1 (tờ hãng một pha);
// N3 makerSheetUses lọc tường minh công suất engPrime / engStandby.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";
import { makerSheetUses, standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const flat = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");

test("N1: cặp '| Bore | 111mm' + '| Stroke | 139mm' chuẩn hoá ra đơn vị mm, gộp với mục NCC '111 × 139' mm", () => {
  const cat = { engines: [{ key: C.keyOf("P086TI"), model: "P086TI", make: "Acme", uses: [] }], alternators: [] };
  const t = { n: 1002, title: "Datasheet: P086TI", header: [], rows: ["| Bore | 111mm", "| Stroke | 139mm"] };
  const s = { id: "acme", role: "engine_maker", names: { en: "Acme Engines" }, specTables: [t] };
  const key = C.keyOf("P086TI"), [u] = makerSheetUses(modelFacts(cat, [s]).get(`engine:${key}`), new Map([["acme", s]]), [], key);
  assert.equal(u.specs[0].value, "111 × 139 mm");
  const n = SN.normalizeRecord(u, t.rows)[0];
  assert.equal(n.unit, "mm");
  assert.deepEqual([n.bore.bore, n.bore.stroke], [111, 139]);
  // Ô không ghi mm (tờ "Bore x stroke (mm) | 170 x 180" một dòng) giữ nguyên chữ nguồn.
  const one = { n: 1, title: "Datasheet: P086TI", header: [], rows: ["| Bore x stroke (mm) | 170 x 180"] };
  const s2 = { ...s, specTables: [one] }, [u2] = makerSheetUses(modelFacts(cat, [s2]).get(`engine:${key}`), new Map([["acme", s2]]), [], key);
  assert.equal(u2.specs[0].value, "170 x 180");
});

test("N3: makerSheetUses không đưa công suất engPrime / engStandby (Volvo Penta) vào bản chuẩn", () => {
  const vp = load("volvo-penta"), byId = new Map([["volvo-penta", vp]]), key = C.keyOf("TAD1342GE-B");
  const t = vp.specTables.find((x) => /^Datasheet: TAD1342GE-B/.test(x.title));
  const facts = t.rows.filter((l) => /prime power kWm|standby power kWm/.test(l)).map((line) => {
    const [label, value] = C.cellsOf(line);
    return { key: /prime/.test(label) ? "engPrime" : "engStandby", label, value, supplierId: "volvo-penta", n: t.n, line };
  });
  assert.ok(facts.length >= 2);
  assert.deepEqual(makerSheetUses(facts, byId, [], key), []);
});

test("N2: gfe-power n1038 (GFE55BSC) bỏ số pha của đầu phát S1L2-R1, giữ số pha của tổ máy; câu căn cứ có trong nguồn", () => {
  const recs = C.fromSupplier(load("gfe-power")).filter((o) => o.n === 1038);
  const alt = recs.find((o) => o.kind === "alternator" && o.model === "S1L2-R1");
  assert.ok(alt, "có bản ghi đầu phát");
  assert.ok(!(alt.specs || []).some((x) => x.key === "altPhase"), "không còn altPhase");
  assert.ok((alt.specs || []).some((x) => x.key === "phase"), "số pha tổ máy giữ");
  const src = fs.readFileSync(path.join(HERE, "sources", "gfe-power", "1038.md"), "utf8");
  assert.ok(flat(src).includes(flat("| Phase / Poles | 3-Phase / 4-Pole")));
  assert.ok(fs.readFileSync(path.join(HERE, "sources", "gfe-power", "1040.md"), "utf8").includes("Single Phase Efficiency Curves"));
  const d = standardOf([load("gfe-power")], { oneSource: [], ctlFeatures: { byModel: new Map() } }).find((x) => x.id === `alternator:${C.keyOf("S1L2-R1")}`);
  assert.ok(!d.fields.phases?.some((x) => x.value === 3), "bản chuẩn không còn pha 3 của đầu phát");
  assert.ok(d.fields.ratings?.every((x) => x.value.phases === 1));
});
