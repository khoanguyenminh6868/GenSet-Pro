// R154 + R276 (review 2026-11-27): a controller manual's line repeated under the next model's section is kept as a row of
// its own when it is that model's evidence (maker-datasheets.mjs controllerSheet), and each fact carries its row index so
// controllers-features.mjs reads a repeated row at its own copy, not at the first one.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { controllerSheet, ownRepeats } from "./maker-datasheets.mjs";
import { controllerSheetFacts } from "./config-bot.mjs";
import { controllerFeatures } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("R154: DSE4610/20 sheet keeps the generator range repeated after the DSE4620-only mains block", () => {
  const s = cn("deep-sea-electronics"), t = s.specTables.find((x) => x.n === 1009);
  const text = fs.readFileSync(path.join(ROOT, "sources", s.id, "1009.md"), "utf8").split("\n").slice(3).join("\n");
  const { rows } = controllerSheet(text, (title, r) => controllerSheetFacts(s, { ...t, rows: r }));
  const line = "26 V to 719 V AC (Ph to Ph)";
  assert.equal(rows.filter((r) => r === line).length, 2);
  assert.deepEqual(rows, t.rows, "cn/ holds the rows controllerSheet gives today");
  const got = controllerSheetFacts(s, t).filter((x) => x.f.line === line).map((x) => x.model);
  assert.ok(got.includes("DSE4610"), `DSE4610 has its generator voltage range: ${got}`);
  // Without facts: one row per line, as before.
  assert.equal(controllerSheet(text).rows.filter((r) => r === line).length, 1);
});

test("R154: a repeat given to the same models (running header) stays one row", () => {
  const all = ["Header A", "x 1", "Header A", "x 2"];
  const facts = [0, 1, 2, 3].map((row) => ({ model: "M1", f: { row } }));
  assert.deepEqual(ownRepeats(all, facts), ["Header A", "x 1", "x 2"]);
  facts[2] = { model: "M2", f: { row: 2 } };
  assert.deepEqual(ownRepeats(all, facts), all);
});

test("R276: a value row repeated under two models' headings is read at its own copy", () => {
  const s = { id: "t-ctl", role: "controller_maker", specTables: [{ n: 1001, title: "Datasheet: HGM6110N HGM6120N controller", header: [], rows: [
    "1 HGM6110N SPECIFICATION",
    "| Working Temperature | (-25~+70)ºC",
    "| Weight | 0.56kg",
    "2 HGM6120N SPECIFICATION",
    "| Working Temperature | (-25~+70)ºC",
    "| Weight | 0.56kg",
  ] }] };
  const facts = controllerSheetFacts(s, s.specTables[0]);
  for (const { f } of facts) assert.equal(s.specTables[0].rows[f.row], f.line);
  const row = (m) => facts.filter((x) => x.model === m && /Temperature/.test(x.f.line)).map((x) => x.f.row);
  assert.deepEqual(row("HGM6110N"), [1]);
  assert.deepEqual(row("HGM6120N"), [4]);
  const { byModel } = controllerFeatures([s]);
  const src = (m) => (byModel.get(m) || []).filter((x) => x.fid === "operating_temp").map((x) => x.src.row);
  assert.deepEqual(src("HGM6110N"), [1]);
  // Before: the first copy's row (1) for both models.
  assert.deepEqual(src("HGM6120N"), [4]);
});
