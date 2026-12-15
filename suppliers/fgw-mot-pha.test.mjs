// sua-nho-1512-2 PR 5 (Khoa duyệt 15/12/2026): tờ fg-wilson MỘT pha theo ngoại lệ tường minh `FGW_ONE_PHASE` (config-bot.mjs
// rowPhaseOf), căn cứ brochure FG Wilson "24 – 220 KVA RANGE" [fg-wilson 7001] + tờ của chính máy; không suy từ điện áp.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rowPhaseOf } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "fg-wilson.json"), "utf8"));
const text = (n) => fs.readFileSync(path.join(ROOT, "sources", "fg-wilson", `${n}.md`), "utf8");
const brochure = text(7001).replace(/\s+/g, " ");
const ONE = [[1079, "P26-3S", "LLB1514J", 24, 26], [1080, "P40-4S", "LLB1514P", 36, 40], [1014, "P26-6S", "LLB1514J", 24, 26], [1019, "P40-3S", "LLB1514P", 36, 40], [1022, "P50-5S", "LL2014J", 45, 50]];
const BLANK = [[1001, "P7.5-1S"], [1002, "P7.5-4S"], [1005, "P11-6S"], [1006, "P12-1S"], [1008, "P14-6S"], [1010, "P16.5-1S"], [1015, "P26-3SU"], [1025, "P55-6S"], [1030, "P90-3S"], [1031, "P90-6S"]];
const built = C.build([S]);
const usesOf = (n, g) => [...built.engines, ...built.alternators].flatMap((e) => e.uses || []).filter((u) => u.supplierId === "fg-wilson" && u.n === n && u.genset === g);

test("căn cứ: brochure ghi Leroy Somer chuẩn cho máy một pha, Marelli cho ba pha; bảng LL… kVA = kW; P33-3 Marelli 30 / 24", () => {
  assert.ok(S.sources.some((s) => s.n === 7001 && s.file === "sources/fg-wilson/7001.md"));
  assert.ok(brochure.includes("the range incorporates the Marelli alternator as standard across three phase models"));
  assert.ok(brochure.includes("The Leroy Somer alternator is available as standard on single phase models or as an option throughout the range."));
  for (const [, g, alt, p, s] of ONE) {
    const name = g === "P26-6S" ? "P26-6S†" : g;
    assert.ok(brochure.includes(`| ${name} | `) && new RegExp(`\\| ${name.replace(/[.†]/g, "\\$&")} \\| [^|]+ \\| ${alt} \\| ${p}\\.0 \\| ${p}\\.0 \\| ${s}\\.0 \\| ${s}\\.0 \\|`).test(brochure), g);
  }
  assert.ok(brochure.includes("| P33-3 | 1103A-33G1 | MJB 160 MB4 | 30.0 | 24.0 | 33.0 | 26.4 |"));
});

test("tờ: hệ số 1, chỉ 240 / 230 / 220 V có số, hàng ba pha 50 Hz trống → rowPhaseOf 1 pha (động cơ + đầu phát)", () => {
  for (const [n, g, , p, s] of ONE) {
    const L = text(n).split("\n").map((x) => x.trim()), at = L.findIndex((x) => /^\| Output Ratings \| 50/.test(x));
    assert.ok(L.includes("Ratings at 1 power factor."), `${g} pf`);
    for (const v of ["415/240V", "400/230V", "380/220V"]) assert.ok(L.slice(at, at + 20).includes(v), `${g} ${v} trống`);
    for (const v of ["240V", "230V", "220V"]) assert.ok(L.slice(at, at + 20).some((x) => x.startsWith(`| ${v} | `)), `${g} ${v}`);
    const us = usesOf(n, g);
    assert.equal(us.length, 2, `${g}: một dòng động cơ + một dòng đầu phát`);
    for (const u of us) assert.equal(rowPhaseOf(u)?.phase, 1, `${g}`);
    assert.match(rowPhaseOf(us[0]).basis, /7001/);
  }
});

test("tờ hệ số 1 không có trong bảng brochure: để trống; tiêu đề bảng đổi thì ngoại lệ hết hiệu lực", () => {
  for (const [n, g] of BLANK) for (const u of usesOf(n, g)) assert.equal(rowPhaseOf(u), null, `${g}`);
  const u = usesOf(1079, "P26-3S")[0];
  assert.equal(rowPhaseOf({ ...u, title: "Datasheet: P26-3S x" }), null);
  assert.equal(rowPhaseOf({ ...u, lines: { ...u.lines, rows: (u.lines.rows || []).filter((l) => l.trim() !== "Ratings at 1 power factor.") } }), null);
  // P33-3 (ba pha, Marelli) không đổi.
  for (const u2 of usesOf(1016, "P33-3")) assert.equal(rowPhaseOf(u2), null);
});

// sua-nho-1512-3 mục 2 (Khoa 15/12/2026 "ghi luôn"): bản chuẩn genset.phases = 1 cho ĐÚNG 5 tờ, cùng danh sách FGW_ONE_PHASE; tờ khác
// của fg-wilson không có số pha nào mới.
test("bản chuẩn: genset.phases = 1 của 5 tờ một pha, raw = dòng tờ, không tờ nào khác", async () => {
  const { standardOf } = await import("./spec-standard.mjs");
  const doc = standardOf([S], { oneSource: [] }).find((d) => d.id === "genset:fg-wilson");
  const ph = Object.entries(doc.models).filter(([, m]) => m.fields.phases).map(([k, m]) => [k, m.model, m.fields.phases]);
  assert.deepEqual(ph.map(([k, model, xs]) => `${k} ${model} ${xs.map((x) => `${x.value}|${x.raw}|n${x.src.n}`).join(",")}`).sort(),
    ["P263S P26-3S 1|Ratings at 1 power factor.|n1079", "P266S P26-6S 1|Ratings at 1 power factor.|n1014", "P403S P40-3S 1|Ratings at 1 power factor.|n1019",
      "P404S@1103C33TG3 P40-4S 1|Ratings at 1 power factor.|n1080", "P505S P50-5S 1|Ratings at 1 power factor.|n1022"]);
});
