// html-o-gop (Khoa 16/12/2026): htmlToText lays a table with rowspan / colspan out as the browser shows it.
// Small hand-written HTML only (no maker page in the repo).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { htmlToText, gridTables, tablesOf } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const lines = (html) => htmlToText(html).split("\n").filter((l) => l.startsWith("|"));

test("rowspan: the cell's text is written again in every row it covers (jichai.com L6190ZLC)", () => {
  const html = `<table><tr><td>Model</td><td>Cylinders</td><td>Rated power,kw/hp</td><td>RPM</td><td>Displacement,L</td><td>Fuel g/kW.h</td></tr>
    <tr><td>L6190ZLC</td><td rowspan="3">6 cylinders, in-line</td><td>540/735</td><td>900</td><td rowspan="3">43.38</td><td rowspan="3">≤ 200</td></tr>
    <tr><td>L6190ZLC-1</td><td>750/1020</td><td>1200</td></tr>
    <tr><td>L6190ZLC-2</td><td>625/850</td><td>1000</td></tr></table>`;
  assert.deepEqual(lines(html), [
    "| Model | Cylinders | Rated power,kw/hp | RPM | Displacement,L | Fuel g/kW.h",
    "| L6190ZLC | 6 cylinders, in-line | 540/735 | 900 | 43.38 | ≤ 200",
    "| L6190ZLC-1 | 6 cylinders, in-line | 750/1020 | 1200 | 43.38 | ≤ 200",
    "| L6190ZLC-2 | 6 cylinders, in-line | 625/850 | 1000 | 43.38 | ≤ 200",
  ]);
});

test("rowspan in the middle: a value never moves under the column to its left (C6190ZLC 39.13 is displacement)", () => {
  const html = `<table><tr><th>Model</th><th>Stroke</th><th>Power</th><th>Displacement</th><th>Fuel</th><th>Lub</th></tr>
    <tr><td>6190ZLC</td><td>210</td><td>450/610</td><td>35.73</td><td rowspan="2">≤ 204</td><td>≤ 1.2</td></tr>
    <tr><td>C6190ZLC</td><td>230</td><td>550/748</td><td>39.13</td><td>≤ 1.0</td></tr></table>`;
  assert.equal(lines(html)[2], "| C6190ZLC | 230 | 550/748 | 39.13 | ≤ 204 | ≤ 1.0");
  // the jichai.com table as tablesOf keeps it: header + every row full width
  const t = tablesOf(fs.readFileSync(path.join(ROOT, "sources", "jichai", "101.md"), "utf8"))[0];
  const w = (l) => l.split("|").length;
  assert.ok(t.rows.length === 40 && t.rows.every((r) => w(r) === w(t.header[0])));
});

test("colspan: the cell's text is written in every column it covers, word for word", () => {
  const html = `<table><tr><td>Model</td><td colspan="2">Power</td><td>Engine</td></tr>
    <tr><td></td><td>Prime</td><td>Standby</td><td></td></tr>
    <tr><td>GS-100</td><td>80</td><td>88</td><td>6BT5.9</td></tr>
    <tr><td>GS-150</td><td colspan="2">120</td><td>6CT8.3</td></tr></table>`;
  assert.deepEqual(lines(html), ["| Model | Power | Power | Engine", "| | Prime | Standby |", "| GS-100 | 80 | 88 | 6BT5.9", "| GS-150 | 120 | 120 | 6CT8.3"]);
});

test("rowspan + colspan together, and a span past the last row stops at the table end", () => {
  const html = `<table><tr><td rowspan="2" colspan="2">A</td><td>b</td></tr><tr><td>c</td></tr><tr><td>x</td><td>y</td><td rowspan="9">z</td></tr></table>`;
  assert.deepEqual(lines(html), ["| A | A | b", "| A | A | c", "| x | y | z"]);
});

test("written once: a row label over split label columns, and a section title (the only cell of its row, to the last column)", () => {
  const html = `<table><tr><td colspan="2">Model</td><td>YCA4.8140-G30</td><td>YCA4.8155-G30</td></tr>
    <tr><td rowspan="2">Generator</td><td>PRP(kWe)</td><td>80</td><td>88</td></tr>
    <tr><td>ESP(kWe)</td><td>88</td><td>100</td></tr>
    <tr><td colspan="4">Perkins Series（60HZ）</td></tr></table>`;
  assert.deepEqual(lines(html), ["| Model | YCA4.8140-G30 | YCA4.8155-G30", "| Generator | PRP(kWe) | 80 | 88", "| Generator | ESP(kWe) | 88 | 100", "| Perkins Series（60HZ）"]);
  // kofo: a series cell (rowspan) in column 0, a title across the other columns
  const kofo = `<table><tr><td>Series</td><td>No.</td><td>Model</td><td>Disp</td></tr>
    <tr><td></td><td colspan="3">Equip with Radiator</td></tr>
    <tr><td rowspan="2">YT</td><td>2</td><td>4YT23-30D</td><td>2.31</td></tr><tr><td>3</td><td>4YT23-36D</td><td>2.31</td></tr></table>`;
  assert.deepEqual(lines(kofo), ["| Series | No. | Model | Disp", "| | Equip with Radiator", "| YT | 2 | 4YT23-30D | 2.31", "| YT | 3 | 4YT23-36D | 2.31"]);
});

test("a colspan cell in column 0 over plain columns is repeated like any other (googol header)", () => {
  const html = `<table><tr><td colspan="2">Generator Set</td><td colspan="2">Diesel Engine</td></tr>
    <tr><td>Genset Model</td><td>Standby</td><td>Engine Model</td><td>Prime</td></tr>
    <tr><td>GPDG3300E</td><td>2640/3300</td><td>QTA20V-EG2950D</td><td>2680</td></tr></table>`;
  assert.deepEqual(lines(html), ["| Generator Set | Generator Set | Diesel Engine | Diesel Engine", "| Genset Model | Standby | Engine Model | Prime", "| GPDG3300E | 2640/3300 | QTA20V-EG2950D | 2680"]);
});

test("cells that cross (staggered table, cnpcjichai.com) leave the table exactly as before", () => {
  const html = `<table><tr><td>Engine Model</td><td>A-2</td><td colspan="2">A-1</td><td colspan="2">A</td></tr>
    <tr><td>Rated power</td><td colspan="2">500kw</td><td colspan="2">600kw</td><td>720kw</td></tr>
    <tr><td>Bore</td><td colspan="5">190mm</td></tr></table>`;
  assert.equal(gridTables(html), html);
  assert.deepEqual(lines(html), ["| Engine Model | A-2 | A-1 | A", "| Rated power | 500kw | 600kw | 720kw", "| Bore | 190mm"]);
});

test("a table with no span, and a table inside a cell, read exactly as before", () => {
  const plain = `<table><tr><td>Model</td><td>kVA</td></tr><tr><td>X1</td><td>10</td></tr></table>`;
  assert.equal(gridTables(plain), plain);
  const span1 = `<table><tr><td rowspan="1" colspan="1">a</td><td>b</td></tr></table>`;
  assert.equal(gridTables(span1), span1);
  const nested = `<table><tr><td rowspan="2">outer<table><tr><td>in</td></tr></table></td><td>1</td></tr><tr><td>2</td></tr></table>`;
  // only the innermost table is laid out; the outer one (it holds a table) is left alone
  assert.match(gridTables(nested), /^<table><tr><td rowspan="2">outer<table>/);
});

test("rowspan in <th>, <tbody> and unquoted span values", () => {
  const html = `<table><tbody><tr><th rowspan=2>Model</th><th colspan=2>Output</th></tr><tr><th>kVA</th><th>kW</th></tr></tbody>
    <tbody><tr><td>P1</td><td>100</td><td>80</td></tr></tbody></table>`;
  assert.deepEqual(lines(html), ["| Model | Output | Output", "| Model | kVA | kW", "| P1 | 100 | 80"]);
  // "<thead>" reads as a cell tag ("<th…"), as before this change: the first line opens with an empty cell either way.
  const th = html.replace("<tbody>", "<thead>").replace("</tbody>", "</thead>");
  assert.equal(lines(th)[0], "| | Model | Output | Output");
});

test("the jichai.com pages saved with the new reader keep every old cell, in order", () => {
  for (const n of [101, 102, 103, 104, 106, 111, 112]) {
    const t = fs.readFileSync(path.join(ROOT, "sources", "jichai", `${n}.md`), "utf8");
    assert.match(t, /^URL: https:\/\/www\.jichai\.com\//);
  }
  const t = fs.readFileSync(path.join(ROOT, "sources", "jichai", "103.md"), "utf8");
  assert.ok(t.includes("| L6190ZLC-1 | Four stroke, pressurized intercooled, water-cooled, direct-injection combustor | 6 cylinders, in-line | 190 | 255 | 750/1020 | 1200 | 43.38 |"));
  const c = fs.readFileSync(path.join(ROOT, "sources", "jichai", "101.md"), "utf8");
  assert.ok(c.includes("| C6190ZLC | Four stroke, pressurized intercooled, water-cooled, direct-injection combustor | 6 cylinders, in-line | 190 | 230 | 550/748 | 1350 | 39.13 | ≤ 204 | ≤ 1.0 |"));
});

// Soát #1818 (16/12/2026): the re-read must never give a table fewer rows than it had. The lighting-tower table n105 of
// specs/jichai.json lost 20 / 39 rows when re-read (its header "| Basic Model |" has a colspan cell in column 0, written once,
// so `tablesOf` saw a header narrower than the rows); it is kept as on main (not re-read: a lighting tower is not used by
// Gợi ý). Row counts on main 2502a152 / 9214a944, every jichai table of cn/ and specs/.
test("every jichai table re-read has at least as many rows as before (n105 kept as on main)", () => {
  const MAIN = { 101: 40, 102: 4, 103: 8, 104: 12, 105: 39, 106: 4, 107: 3, 108: 3, 109: 3, 110: 2, 111: 5, 112: 6, 113: 5 };
  const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "jichai.json"), "utf8")).specTables;
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, "specs", "jichai.json"), "utf8"));
  for (const [where, ts] of [["cn", cn], ["specs", specs]]) for (const t of ts.filter((x) => MAIN[x.n])) {
    assert.ok(t.rows.length >= MAIN[t.n], `${where} n${t.n}: ${t.rows.length} < ${MAIN[t.n]} rows`);
  }
  const tower = specs.find((t) => t.n === 105);
  assert.equal(tower.rows.length, 39);
  assert.ok(tower.rows.some((r) => /Fuel tank capacity/i.test(r)));
});
