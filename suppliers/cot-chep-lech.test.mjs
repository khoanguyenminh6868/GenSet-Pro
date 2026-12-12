// node --test suppliers/cot-chep-lech.test.mjs — cột chép lệch của victory-generator n114 và agestar (Khoa 01/12/2026, "gói 2" +
// đầu phát mức A): COT_CHEP_LECH trong web/catalog.js. Báo cáo dieu-phoi nghiem-thu/cot-chep-lech.md + .tsv, nghiem-thu/sua-cot-chep-lech.md.
// Mọi ca là dòng thật của suppliers/cn/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r?.specs || []).find((x) => x.key === k)?.value;
const READ = {};
const recs = (id) => {
  if (!READ[id]) { const notes = []; READ[id] = { rows: C.fromSupplier(real(id), notes), notes }; }
  return READ[id];
};
const at = (id, n, table, kind = "engine") => recs(id).rows.filter((r) => r.kind === kind && r.n === n && r.table === table);
const row = (rs, i) => rs.find((r) => r.row === i);
let FULL;
const full = () => FULL || (FULL = C.build(fs.readdirSync(new URL("./cn/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => real(f.slice(0, -5))).filter((s) => s.status !== "incomplete")));
const hits = (id) => recs(id).notes.filter((x) => x.reason === "ngoại lệ theo dòng" && /cot-chep-lech/.test(x.detail));

test("C1 victory n114: dung tích 4.16 của khối D226B chép sang WP4D66 → bỏ riêng dung tích; D226B và WP4D100 giữ như main", () => {
  const b23 = at("victory-generator", 114, 23), b24 = at("victory-generator", 114, 24);
  for (const [rs, i, model] of [[b23, 3, "WP4D66E200"], [b23, 4, "WP4D66E200"], [b24, 4, "WP4D66E201"]]) {
    const r = row(rs, i);
    assert.equal(r.model, model);
    assert.ok(r.line.split("|").map((x) => x.trim()).includes("4.16"), "nguồn ghi 4.16");
    assert.equal(spec(r, "disp"), undefined, `${r.genset} ${model}`);
    assert.equal(spec(r, "cyl"), "4"); assert.ok(spec(r, "oil"), "dầu 10.25 giữ"); // chỉ bỏ dung tích
  }
  assert.equal(spec(row(b23, 0), "disp"), "3.12");               // D226B: khối đúng, giữ
  assert.equal(spec(row(b23, 0), "oil"), "7.75");
  // build(): WP4D66E201 từ hoà 4.5 | 4.16 về 4.5, WP4D66E200 mất 4.16
  const e = full().engines;
  assert.deepEqual(e.find((x) => x.key === "WP4D66E201").specs.find((s) => s.key === "disp").values.map((v) => v.value), ["4.5"]);
  assert.deepEqual(e.find((x) => x.key === "WP4D66E200").specs.find((s) => s.key === "disp").values.map((v) => v.value), ["4.5"]);
});

test("C2 victory n114: dầu bôi trơn 14 của khối chép (WP4D100 … WP13D) → bỏ 14 dòng; dòng đầu D226B / WP4D66 giữ", () => {
  const b23 = at("victory-generator", 114, 23), b24 = at("victory-generator", 114, 24);
  const gone = [[b23, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter((i) => row(b23, i))], [b24, [5, 6, 7, 8, 9].filter((i) => row(b24, i))]];
  let n = 0;
  for (const [rs, idx] of gone) for (const i of idx) {
    const r = row(rs, i);
    if (!/\| 14 \| 25\.8 \|/.test(r.line)) continue;
    assert.equal(spec(r, "oil"), undefined, r.genset); n++;
  }
  assert.equal(n, 14);
  assert.equal(spec(row(b23, 3), "oil"), "10.25");               // WP4D66E200: 10.25 đúng (NCC khác ghi 10)
  assert.equal(spec(row(b23, 0), "oil"), "7.75");
  assert.equal(spec(row(b23, 8), "coolant"), "25.8", "nước làm mát (mức B) để lại, không đụng");
  assert.ok(spec(row(b23, 8), "weight"), "khối lượng giữ");
  // WP4D118E200 không NCC nào khác ghi dầu → khoá mất số dầu
  const e = full().engines.find((x) => x.key === "WP4D118E200");
  assert.equal(e.specs.find((s) => s.key === "oil"), undefined);
});

test("C3 agestar n104 b5 / n118 b29: phần phải chép từ b4 / b28 → bỏ kích thước + khối lượng của 17 / 15 dòng, cả engine lẫn alternator", () => {
  for (const [n, t, rowsGone, kept] of [[104, 5, [9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28], [0, 1, 2]], [118, 29, [9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], [0, 1, 2]]]) {
    for (const kind of ["engine", "alternator"]) {
      const rs = at("agestar", n, t, kind);
      for (const i of rowsGone) { const r = row(rs, i); if (kind === "alternator" && [17, 24, 25].includes(i)) { assert.equal(r, undefined, "bản alternator của 6 dòng mức A đã bỏ (C6)"); continue; } assert.ok(r, `${n} b${t} ${i} ${kind}`); assert.equal(spec(r, "dims"), undefined, `${n}/${i}`); assert.equal(spec(r, "weight"), undefined, `${n}/${i}`); }
      for (const i of kept) { const r = row(rs, i); if (r) assert.ok(spec(r, "weight") || spec(r, "dims"), `${n} b${t} dòng ${i} (không trong danh sách) giữ`); }
    }
  }
  // dòng cùng chỉ số của bảng 50 Hz (b4 / b28) không đụng, kể cả GC-440 / 480 / 495 (mức C: để lại)
  for (const [n, t] of [[104, 4], [118, 28]]) for (const i of [18, 19, 20]) assert.ok(spec(row(at("agestar", n, t), i), "weight"), `b${t} dòng ${i}`);
  // dòng nguồn nguyên văn khớp (GC198(S) 60 Hz n104)
  const g = row(at("agestar", 104, 5), 17);
  assert.equal(g.line, "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2400");
});

test("C4 agestar n110 b15: kích thước của bản có vỏ cách âm (n121 b33) ở 33 / 33 dòng → bỏ kích thước, giữ khối lượng; b14 giữ", () => {
  const b15 = at("agestar", 110, 15), b14 = at("agestar", 110, 14);
  // 32 bản ghi động cơ (33 dòng): dòng GR138 "R6 l 05AZLDS1 | … | ASG274E" không còn bản ghi động cơ ASG274E (ô động cơ OCR vỡ,
  // ASG274E là đầu phát; no-nho-bo-doc 12/12/2026, ROLE_FIX_ROWS); bản ghi đầu phát của dòng đó vẫn bỏ kích thước như mọi dòng của b15.
  assert.equal(b15.length, 32);
  for (const r of b15) { assert.equal(spec(r, "dims"), undefined, r.genset); assert.ok(spec(r, "weight"), r.genset); }
  assert.ok(b14.every((r) => spec(r, "dims")), "bảng 50 Hz bản mở giữ kích thước");
  const alt = at("agestar", 110, 15, "alternator");
  for (const r of alt) assert.equal(spec(r, "dims"), undefined, r.model);
});

test("C5 agestar n107 b10: khối lượng GW413 → bỏ 1 ô; 4 ô GW344 / GW413 của n103 b3 và n107 b11 (nguồn tự mâu thuẫn, không biết ô nào sai) GIỮ khối lượng; dòng GW495 và bảng 50 Hz giữ", () => {
  assert.equal(spec(row(at("agestar", 107, 10), 11), "weight"), undefined, "n107 b10 GW413");
  for (const [n, t, idx] of [[103, 3, [10, 11]], [107, 11, [10, 11]]]) for (const i of idx) assert.ok(spec(row(at("agestar", n, t), i), "weight"), `n${n} b${t} ${i} giữ khối lượng`);
  assert.ok(spec(row(at("agestar", 103, 3), 12), "weight"));     // GW495(S) 3860
  assert.equal(spec(row(at("agestar", 103, 2), 10), "weight"), "3000");
  assert.equal(spec(row(at("agestar", 107, 10), 10), "weight"), "2870");
  assert.ok(spec(row(at("agestar", 107, 11), 12), "weight"));
});

test("C6 dropalt: 6 dòng mức A mất mã đầu phát (engine `other` = null, bản alternator của dòng không còn); 26 dòng mức A2 và b4 / b28 không đụng", () => {
  const gone = { 104: [[17, "ASG274H"], [24, "ASG444D"], [25, "ASG444E"]], 118: [[17, "ASG274H"], [24, "ASG444D"], [25, "ASG444E"]] };
  for (const [n, t] of [[104, 5], [118, 29]]) {
    const E = at("agestar", n, t), A = at("agestar", n, t, "alternator");
    for (const [i, code] of gone[n]) {
      const e = row(E, i);
      assert.equal(e.other, null, `${n}/${i}`);
      assert.ok(e.line.includes(`| ${code} |`), "dòng nguồn ghi " + code);
      assert.equal(A.find((r) => r.row === i), undefined, `${n}/${i}: bản alternator bỏ`);
      assert.ok(spec(e, "dims") === undefined && spec(e, "weight") === undefined, "kích thước / khối lượng cũng bỏ (C3)");
    }
    // A2 (chưa làm): vẫn có `other` và bản alternator
    for (const i of [9, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 26]) { assert.ok(row(E, i)?.other, `${n}/${i}`); assert.ok(row(A, i), `${n}/${i}`); }
  }
  for (const [n, t] of [[104, 4], [118, 28]]) for (const i of [15, 27, 29]) assert.ok(row(at("agestar", n, t), i).other, `b${t} dòng ${i} giữ đầu phát`);
  // build(): 3 cặp động cơ → đầu phát chỉ agestar ghi thì mất hẳn; khoá đầu phát còn nhờ dòng khác
  const B = full();
  const pair = (eKey, a) => B.engines.find((x) => x.key === eKey).uses.filter((u) => u.other && C.keyOf(u.other) === C.keyOf(a)).length;
  assert.equal(pair("6CTA83G2", "ASG274H"), 0); assert.equal(pair("KTA19G2", "ASG444D"), 0); assert.equal(pair("KTA19G3", "ASG444E"), 0);
  assert.ok(pair("6CTA83G2", "ASG274G") > 0 && pair("KTA19G2", "ASG444F") > 0);
});

test("số mục khớp: mỗi mục trúng đúng bản ghi (agestar 66 mục dropspec + 6 dropalt, mỗi mục engine + alternator; victory 17 mục)", () => {
  const ag = hits("agestar"), vi = hits("victory-generator");
  // GR138 "R6 l 05AZLDS1" (n110 b15 dòng 25): ô động cơ không phải mã nên main đọc ASG274E làm động cơ, dòng chỉ có 1 bản ghi (đọc như main)
  assert.equal(ag.filter((x) => /dropspec/.test(x.detail)).length, 66 * 2 - 1);
  assert.equal(ag.filter((x) => /dropalt/.test(x.detail)).length, 6 * 2);
  assert.equal(vi.length, 17);
});
