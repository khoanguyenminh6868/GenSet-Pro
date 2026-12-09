// Brochure / rating card nhiều model của chính hãng (brochure-nhieu-model, 09/12/2026): mỗi số gắn đúng hàng (model), cột (mức,
// tốc độ, tần số) của chính bảng; số không gắn chắc chắn thì bỏ. Đọc TỆP NGUỒN thật sources/<id>/7001+.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";
import { brochureRatings } from "./brochure-ratings.mjs";
import { makerConstCells } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "sources");
const read = (id, n) => brochureRatings(fs.readFileSync(path.join(DIR, id, `${n}.md`), "utf8"), { isModel: C.isCode });
const pick = (r, model, rating, rpm) => r.ratings.filter((x) => x.model === model && x.rating === rating && (!rpm || x.rpm === rpm)).map((x) => x.kW);

test("bố cục A (Baudouin rating card): ESP / PRP gross kWm theo cột RPM của hàng", () => {
  const r = read("baudouin", 7001);
  assert.deepEqual(pick(r, "12M33G1650/5", "standby"), [1450]);
  assert.deepEqual(pick(r, "8M21G3D3/6", "prime"), [530]);
  assert.ok(r.ratings.every((x) => x.part === "engine" && x.gross === true));
  assert.ok(r.ratings.filter((x) => x.model === "8M21G3D3/6").every((x) => x.rpm === 1800 && x.hz === 60));
  // COP / DCP không ghi thành prime / standby
  assert.ok(r.ratings.every((x) => x.rating === "prime" || x.rating === "standby"));
});

test("dấu chú thích: '^' giữ (khoá danh mục giữ, isEspCode), 'ᴬ' bỏ, không có khoá rác", () => {
  const r = read("baudouin", 7001);
  assert.ok(r.ratings.some((x) => x.model === "12M26G1000/6^"));
  assert.deepEqual(pick(r, "4M06GT25/5", "prime"), [23]);
  assert.ok(!r.ratings.some((x) => /ᴬ|\*$/.test(x.model)));
  // "^": tờ ghi "PRP Power is for reference only" → chỉ còn ESP
  assert.deepEqual(pick(r, "12M26G1000/6^", "prime"), []);
  assert.deepEqual(pick(r, "12M26G1000/6^", "standby"), [1115]);
});

test("model hai hàng khác số cùng mức / tần số trong một tờ → bỏ cả hai", () => {
  const r = read("baudouin", 7006);
  assert.deepEqual(pick(r, "6M21G460/6", "prime"), [450]);
  const r53 = read("baudouin", 7001);
  assert.equal(pick(r53, "6M21G460/6", "prime").length, 0);
  assert.ok(r53.dropped.some((d) => /6M21G460\/6/.test(JSON.stringify(d))));
});

test("bố cục B (Mitsubishi): cặp kWm / kVA, rpm ↔ Hz khớp; hàng Switchable bị bỏ", () => {
  const r = read("mitsubishi-engines", 7001);
  assert.deepEqual(pick(r, "S12R-PTA", "standby", 1500), [1190]);
  assert.deepEqual(pick(r, "S6R-A2PTAW", "prime", 1500), [541]);
  assert.ok(!r.ratings.some((x) => /Switchable/.test(x.model)));
  assert.ok(!pick(r, "S12R-PTA", "prime", 1500).includes(1110));
  assert.ok(r.ratings.every((x) => (x.rpm === 1500 && x.hz === 50) || (x.rpm === 1800 && x.hz === 60) || ![1500, 1800].includes(x.rpm)));
});

test("bố cục C (HD Hyundai 2025): ô 'Standby / Prime / Continuous' theo tốc độ tiêu đề", () => {
  const r = read("hd-hyundai-infracore", 7002);
  assert.deepEqual(pick(r, "DP126CD", "prime", 1500), [376]);
  assert.deepEqual(pick(r, "DP158LD", "standby", 1500), [510]);
  assert.deepEqual(pick(r, "DP034CDV", "prime", 1800), [103]);
});

test("Perkins net kWm theo cột tần số", () => {
  const r = read("perkins", 7001);
  assert.deepEqual(pick(r, "1103D-33G2", "prime", 1500), [29]);
  assert.deepEqual(pick(r, "1103D-33G2", "standby", 1500), [32]);
  assert.ok(r.ratings.filter((x) => x.model === "1103D-33G2").every((x) => x.gross === false));
});

test("chữ không phải bảng công suất động cơ thì không ra gì", () => {
  assert.deepEqual(brochureRatings("Prime Standby\nkVA kW kVA kW\nAB123 10 8 11 9\n", { isModel: C.isCode }).ratings, []);
  assert.deepEqual(brochureRatings("", { isModel: C.isCode }).ratings, []);
});

test("makerConstCells nhận nhãn có đơn vị '| Bore mm |' / '| Stroke mm |' (Cummins QSK60-G6)", () => {
  const v = Object.fromEntries(makerConstCells(["| Bore mm | 159", "| Stroke mm | 190"]).map((x) => [x.key, x.value]));
  assert.ok(v.bore && /159/.test(v.bore) && /190/.test(v.bore), JSON.stringify(v));
});
