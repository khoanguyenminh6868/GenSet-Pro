// Số cực / tốc độ của tờ đầu phát vào bản chuẩn (so-cuc-dau-phat, điều phối 08/12/2026; đặc tả Gợi ý 3b.2, soát #1362 L5).
// Chỉ chữ tờ ghi: không suy số cực từ tốc độ hay ngược lại; tờ tự lệch n = 120 f / p thì bỏ cả hai. Chưa nối Gợi ý: sourceRatings /
// altSheetAttrs (config-bot) không đổi. Dùng chữ nguồn đã lưu trong sources/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hzSpeeds, sheetPoles, rowPoles, ratingsOf, altSheetAttrs } from "./ratings.mjs";
import { speedPolesOf, standardOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const sp = (l) => hzSpeeds([l]).map((s) => [s.hz, s.rpm]);

test("tốc độ gắn tần số: mọi cách ghi trên tờ đã lưu; không tần số thì không đọc", () => {
  assert.deepEqual(sp("Star              380V   50Hz/1500rpm"), [[50, 1500]]); // Ratings Book
  assert.deepEqual(sp("| 60Hz/1800RPM | Standard Winding | / Power Factor 0.8"), [[60, 1800]]); // Kwise
  assert.deepEqual(sp("| Frequency | 50Hz - 1500rpm | 60Hz - 1800rpm"), [[50, 1500], [60, 1800]]); // Linz
  assert.deepEqual(sp("| Model | Frequency | 50Hz(1500rpm) | 60Hz(1800rpm)"), [[50, 1500], [60, 1800]]); // Shangyan
  assert.deepEqual(sp("| Model | 50Hz (3000rpm) | 60Hz (3600rpm)"), [[50, 3000], [60, 3600]]);
  assert.deepEqual(sp("WINDING QY12 Datasheet for 4 poles -50Hz @ 1500rpm/ 60Hz @ 1800rpm"), [[50, 1500], [60, 1800]]); // Firstall
  assert.deepEqual(sp("Ratings 50 Hz - 1500 R.P.M. 12-wire"), [[50, 1500]]); // Leroy-Somer
  assert.deepEqual(sp("| Ratings 50 Hz - | 1 500 R.P.M."), [[50, 1500]]); // LSA 44.3: ô tách
  assert.deepEqual(sp("| Ratings 50 Hz | - | 1500 R.P.M. - 6 & 12-wire"), [[50, 1500]]); // TAL-A42
  assert.deepEqual(sp("| Ratings | 50 | Hz - 1 500 R.P.M."), [[50, 1500]]); // TAL 046
  assert.deepEqual(sp("4 POLES - 1 500 R.P.M."), []); // LSA 53.2 / 54.2: không ghi tần số
  assert.deepEqual(sp("| Overspeed | 2 250 R.P.M."), []);
  assert.deepEqual(sp("| Maximum speed | 2250rpm"), []);
});

test("số cực của tờ: nhãn, chữ, dòng Linz bị cắt; bỏ URL và thiết bị khác", () => {
  const v = (t) => sheetPoles(t).map((p) => [p.value, p.lines]);
  assert.deepEqual(v("| Number of Poles | 4"), [[4, ["| Number of Poles | 4"]]]);
  assert.deepEqual(v("| Pole number | 4"), [[4, ["| Pole number | 4"]]]);
  assert.deepEqual(v("| Pole极数 | 4"), [[4, ["| Pole极数 | 4"]]]);
  assert.deepEqual(v("Low Voltage Alternators - 4 poles"), [[4, ["Low Voltage Alternators - 4 poles"]]]);
  assert.deepEqual(v("| LSA | 43.2 - 4 Pole"), [[4, ["| LSA | 43.2 - 4 Pole"]]]);
  assert.deepEqual(v("| Three-Phase brushless synchronous alternator with AVR | - | 4\npoles"), [[4, ["| Three-Phase brushless synchronous alternator with AVR | - | 4", "poles"]]]);
  assert.deepEqual(v("URL: https://www.sypower.com/product_1/x_GR160_4-Pole_Single_Phase_Alternator.html"), []);
  assert.deepEqual(v("| 4 pole MCCB breaker"), []);
  assert.deepEqual(v("winding, with the 2/3 pitch and carefully selected pole and tooth designs"), []);
  assert.deepEqual(v("• 6/4: Winding number / number of poles"), []);
  assert.deepEqual(rowPoles(["4 POLE Three Phase", "Star 400V 50Hz/1500rpm"]), { value: 4, lines: ["4 POLE Three Phase"] });
  assert.equal(rowPoles(["4 POLE High Voltage"]), null);
});

const row = (o) => ({ part: "alternator", model: "X1", supplierId: "s", n: 1, hz: 50, phase: 3, volt: 400, kVA: 10, kW: 8, lines: [], ...o });
test("speedPolesOf: theo dòng, tờ ghi đúng một số, lệch n = 120 f / p thì bỏ cả hai", () => {
  // Tốc độ của dòng ở chính `lines`; số cực của cả tờ.
  let r = [row({ lines: ["| 50Hz/1500RPM | Standard"] }), row({ hz: 60, lines: ["| 60Hz/1800RPM | Standard"] })];
  let o = speedPolesOf(r, () => "| Number of poles | 4\n| 50Hz/1500RPM | Standard\n| 60Hz/1800RPM | Standard");
  assert.deepEqual(r.map((x) => o.speed.get(x)?.rpm), [1500, 1800]);
  assert.deepEqual(o.poles.map((p) => [p.value, p.lines]), [[4, ["| Number of poles | 4"]]]);
  // Dòng không mang cụm: tờ ghi đúng một tốc độ cho tần số đó (Firstall).
  r = [row({ lines: ["| Rated power | kVA | 2135"] })];
  o = speedPolesOf(r, () => "WINDING QY12 Datasheet for 4 poles -50Hz @ 1500rpm/ 60Hz @ 1800rpm");
  assert.equal(o.speed.get(r[0]).rpm, 1500);
  // Tờ ghi hai tốc độ cho cùng tần số, dòng không mang cụm → không ghi.
  r = [row({ lines: ["HCI1 10 8"] })];
  o = speedPolesOf(r, () => "50Hz/1500rpm\n50Hz/3000rpm");
  assert.equal(o.speed.size, 0);
  // Tờ ghi 2, 4, 6 cực → không số cực của tờ; dòng có mục bảng thì theo bảng.
  r = [row({ lines: ["2 POLE Three Phase", "Star 400V 50Hz/3000rpm"] }), row({ model: "X2", lines: ["Star 400V 50Hz/1500rpm"] })];
  o = speedPolesOf(r, () => "2 POLE Three Phase\n4 POLE Three Phase\n6 POLE Three Phase");
  assert.deepEqual(o.poles.map((p) => p.value), [2]);
  assert.deepEqual(r.map((x) => o.speed.get(x)?.rpm), [3000, 1500]);
  // Shangyan GR180: tiêu đề "4-Pole" mà bảng "50Hz (3000rpm)" → bỏ tốc độ lẫn số cực của tờ.
  r = [row({ lines: ["| Model | 50Hz (3000rpm) | 60Hz (3600rpm)"] }), row({ hz: 60, lines: ["| Model | 50Hz (3000rpm) | 60Hz (3600rpm)"] })];
  o = speedPolesOf(r, () => "30KVA-46.9KVA GR180 4-Pole Three Phase Alternator-SHANGYAN POWER");
  assert.equal(o.speed.size, 0);
  assert.equal(o.poles.length, 0);
  assert.equal(o.conflicts.length, 2);
});

test("chưa nối Gợi ý: config-bot không gọi bộ đọc mới, dòng ratingsOf không mang tốc độ", () => {
  const cb = fs.readFileSync(path.join(ROOT, "config-bot.mjs"), "utf8");
  for (const f of ["hzSpeeds", "sheetPoles", "rowPoles", "speedPolesOf"]) assert.equal(cb.includes(f), false, f);
  assert.ok(ratingsOf(src("kwise-generator", 1001)).every((x) => x.rpm === undefined));
  assert.equal(typeof altSheetAttrs, "function");
});

test("Shangyan: tờ tự lệch n = 120 f / p thì bỏ cả hai; tờ khớp thì đọc", () => {
  const of = (n) => { const t = src("shangyan-jiangsu", n); return speedPolesOf(ratingsOf(t).filter((x) => x.part === "alternator").map((x) => ({ ...x, supplierId: "shangyan-jiangsu", n })), () => t); };
  for (const n of [106, 107, 114, 115, 116]) {
    const o = of(n);
    assert.equal(o.speed.size, 0, n);
    assert.equal(o.poles.length, 0, n);
    assert.ok(o.conflicts.length > 0, n);
  }
  const ok = of(105); // "12.5KVA-31.3KVA GR160 4-Pole Three Phase Alternator", "| Model | 50Hz (1500rpm) | 60Hz (1800rpm)"
  assert.deepEqual(ok.poles.map((p) => p.value), [4]);
  assert.deepEqual([...new Set([...ok.speed.values()].map((s) => s.rpm))].sort(), [1500, 1800]);
  assert.equal(ok.conflicts.length, 0);
});

test("bản chuẩn: số cực + tốc độ đúng dòng, nguyên văn nằm trong tờ đã lưu", () => {
  const rr = {};
  const docs = standardOf([load("stamford-avk-china"), load("leroy-somer-fuzhou"), load("shangyan-jiangsu"), load("mecc-alte"), load("wintpower"),
    load("stone-power"), load("depco-power"), load("jet-power"), load("keliang-fuan"), load("welland-power")], { oneSource: [], ratingsReport: rr });
  const doc = (id) => docs.find((d) => d.id === id);
  const verb = (it, s) => assert.ok(src(s.supplierId, s.n).includes(it), `${it} ∉ ${s.supplierId}/${s.n}`);
  // HCI444C: Ratings Book, mỗi bảng ghi "50Hz/1500rpm" / "60Hz/1800rpm"; số cực từ mục bảng "4 POLE Three Phase".
  const h = doc("alternator:HCI444C");
  assert.deepEqual(h.fields.poles.map((p) => [p.value, p.raw, p.src.n]), [[4, "4 POLE Three Phase", 2001]]);
  for (const it of h.fields.ratings) {
    assert.equal(it.value.rpm, it.value.hz === 50 ? 1500 : 1800);
    assert.match(it.value.rpm_raw, new RegExp(`${it.value.hz}Hz/${it.value.rpm}rpm`));
    verb(it.value.rpm_raw, it.value.rpm_src);
  }
  // LSA 44.3 S2: "| Ratings 50 Hz - | 1 500 R.P.M." (ô tách) và tiêu đề "Low Voltage Alternator - 4 poles".
  const l = doc("alternator:LSA443S2");
  assert.deepEqual(l.fields.poles.map((p) => [p.value, p.raw]), [[4, "Low Voltage Alternator - 4 poles"]]);
  assert.deepEqual([...new Set(l.fields.ratings.map((it) => `${it.value.hz}:${it.value.rpm}:${it.value.rpm_raw}`))].sort(),
    ["50:1500:| Ratings 50 Hz - | 1 500 R.P.M.", "60:1800:| Ratings 60 Hz - | 1 800 R.P.M."]);
  // Mecc Alte: "| Pole number | 4", tờ không ghi tốc độ → không rpm.
  const m = doc("alternator:ECP341L4C");
  assert.deepEqual(m.fields.poles.map((p) => [p.value, p.raw]), [[4, "| Pole number | 4"]]);
  assert.ok(m.fields.ratings.every((it) => it.value.rpm === undefined));
  // Wintpower: tờ không ghi số cực / tốc độ → để trống.
  const w = doc("alternator:WT224D");
  assert.equal(w.fields.poles, undefined);
  assert.ok(w.fields.ratings.every((it) => it.value.rpm === undefined));
  // UCI274C: dòng tờ riêng n1002 (không ghi tốc độ) không có rpm; dòng Ratings Book có.
  const u = doc("alternator:UCI274C");
  assert.ok(u.fields.ratings.some((it) => it.value.rpm === undefined) && u.fields.ratings.some((it) => it.value.rpm != null));
  assert.ok(u.fields.ratings.filter((it) => it.value.rpm != null).every((it) => it.value.rpm_src.n === 2001));
  assert.deepEqual(rr.conflicts, []);
  for (const d of docs.filter((x) => x.part === "alternator")) {
    for (const p of d.fields.poles || []) if (p.src) verb(p.raw, p.src);
    for (const it of d.fields.ratings || []) if (it.value.rpm != null) verb(it.value.rpm_raw, it.value.rpm_src);
  }
});
