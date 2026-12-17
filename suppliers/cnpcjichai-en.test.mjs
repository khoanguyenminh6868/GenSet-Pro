// cnpcjichai-en (Khoa 16/12/2026, html-o-gop C1 a): three English pages of cnpcjichai.com (same maker as jichai.com) are
// tables n1001–1003 of cn/jichai.json. Rows whose figures differ from jichai.com for the same model are left out of the tables
// (the saved pages keep them): H12V190 "Net weight" (9300 kg; jichai.com n104 9500), L6190 "Fuel consumption" / "Oil consumption"
// (≤188 / ≤0.9; jichai.com n103 ≤200 / ≤1.0), and on the A12V190 page the second "A12V190ZLC-1" column (1080 kW / 1350 rpm =
// A12V190ZLC1 of jichai.com n102): a middle column cannot be cut from a verbatim row, so its two differing rows (Rated power,
// Speed) go and the column is the same as the first "A12V190ZLC-1".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";
import { norm } from "./verify.mjs";

const C = globalThis.GenbidCatalog;
const rec = JSON.parse(fs.readFileSync(new URL("./cn/jichai.json", import.meta.url), "utf8"));
const tables = rec.specTables.filter((t) => t.n >= 1001 && t.n <= 1003);
const labels = (n) => tables.find((t) => t.n === n).rows.map((r) => r.split("|")[1].trim());

test("three cnpcjichai.com tables, each with its source page; every line verbatim in the saved page", () => {
  assert.deepEqual(tables.map((t) => t.n), [1001, 1002, 1003]);
  for (const t of tables) {
    const s = rec.sources.find((x) => x.n === t.n);
    assert.match(s.url, /^https:\/\/www\.cnpcjichai\.com\//);
    const text = norm(fs.readFileSync(new URL(`./${s.file}`, import.meta.url), "utf8"));
    for (const l of [...t.header, ...t.rows]) assert.ok(text.includes(norm(l)), `n${t.n}: ${l}`);
  }
});

test("rows that differ from jichai.com are not in the tables (the saved pages keep them)", () => {
  assert.ok(!labels(1001).includes("Net weight"));
  assert.ok(!labels(1002).includes("Fuel consumption") && !labels(1002).includes("Oil consumption"));
  assert.ok(!labels(1003).includes("Rated power") && !labels(1003).includes("Speed"));
  for (const n of [1001, 1002, 1003]) assert.ok(labels(n).includes("Compression ratio"));
  assert.match(fs.readFileSync(new URL("./sources/jichai/1001.md", import.meta.url), "utf8"), /\| Net weight \| 9300kg/);
});

test("compression ratio 14.5:1 for the 10 models of the three pages, and no figure of the dropped rows", () => {
  const got = C.fromSupplier(rec).filter((o) => +o.n >= 1001 && +o.n <= 1003);
  const compr = new Set(got.filter((o) => o.specs.some((s) => s.key === "compr" && s.value === "14.5:1")).map((o) => C.keyOf(o.model)));
  assert.deepEqual([...compr].sort(), ["A12V190ZLC", "A12V190ZLC1", "A12V190ZLC2", "H12V190ZLC", "H12V190ZLC1", "H12V190ZLC2",
    "H12V190ZLC3", "L6190ZLC", "L6190ZLC1", "L6190ZLC2"]);
  assert.ok(!got.filter((o) => /^H12V/.test(o.model)).some((o) => o.specs.some((s) => s.key === "weight")));
  assert.ok(!got.filter((o) => /^L6190/.test(o.model)).some((o) => o.specs.some((s) => s.key === "fuel")));
});
