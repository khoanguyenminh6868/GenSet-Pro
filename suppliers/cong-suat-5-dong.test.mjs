// node --test suppliers/cong-suat-5-dong.test.mjs — cong-suat-5-dong (Khoa duyệt 14/12/2026; nghiem-thu/cong-suat-ghi-sai.md mục "Sai rõ"
// nhánh dieu-phoi): (1) depco-power n2548 / n2632 / n2013 và genlitec n523 sửa công suất bằng ngoại lệ `fixpower` (CONG_SUAT_GHI_SAI của
// web/catalog.js) theo phần đầu / câu mở đầu của chính trang; (2) repower-gas n1001: bộ đọc bảng nhãn (`fromLabelTable`) đọc ô
// "500/625 kw/kva" (hai số rồi hai đơn vị cùng thứ tự), trước đó lấy "| Rated power | 660 kw" của động cơ làm công suất tổ máy.
// Dòng nguồn thật của suppliers/cn; ca âm đổi số nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const KHOA = "Khoa 14/12/2026 (cong-suat-5-dong)";
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
const recs = (s, n) => C.fromSupplier(s).filter((r) => r.n === n);
const edit = (s, n, from, to) => { for (const t of s.specTables) if (t.n === n) t.rows = t.rows.map((x) => (x === from ? to : x)); return s; };

test("depco n2548 / n2632 / n2013 / n2253 / n2518 / n2611 / n2612 / n2614: công suất theo phần đầu chính trang (cả bản ghi đầu phát cùng dòng)", () => {
  const want = { 2548: ["DPK-DW-55", [40, 50, 44, 55], 2], 2632: ["DPK-DB-35", [26, 32, 28, 35], 2], 2013: ["DPK-DYM-44", [32, 40, 35, 44], 1],
    // Khoa duyệt thêm 14/12/2026 (soat-1679 mục 5): bảng chép số máy nhỏ hơn
    2253: ["DPK-DM-550", [400, 500, 440, 550], 1], 2518: ["DPK-DP-275", [200, 250, 220, 275], 1], 2611: ["DPK-DP-88", [64, 80, 70, 88], 2],
    2612: ["DPK-DP-88", [64, 80, 70, 88], 2], 2614: ["DPK-DP-66", [48, 60, 53, 66], 2] };
  const s = sup("depco-power");
  for (const [n, [genset, [pk, pa, sk, sa], kinds]] of Object.entries(want)) {
    const rs = recs(s, +n).filter((r) => r.genset === genset);
    assert.equal(rs.length, kinds, `${n} số bản ghi`);
    for (const r of rs) {
      assert.deepEqual(r.power, { prime: { kW: pk, kVA: pa }, standby: { kW: sk, kVA: sa } }, `${n} ${r.kind}`);
      assert.equal(r.powerFixed.length, 4);
      assert.ok(r.powerFixed.every((f) => f.khoa === KHOA && f.why && f.src));
    }
    // Căn cứ: phần đầu chính trang có đúng các số đó (nhãn rồi số ở dòng sau).
    const L = src("depco-power", n).split(/\r?\n/);
    for (const [i, lab] of ["PRP (kW):", "PRP (kVA):", "ESP (kW):", "ESP (kVA):"].entries()) assert.equal(L[L.indexOf(lab) + 1].trim(), String([pk, pa, sk, sa][i]), `${n} ${lab}`);
    assert.equal(L[L.indexOf("Item NO.:") + 1].trim(), genset);
  }
  assert.deepEqual(recs(s, 2013)[0].powerFixed.map((f) => f.from), [null, null, null, null]);
});

test("genlitec n523 (BF4M2012): prime 54 / 68, standby 60 / 75 theo câu mở đầu trang", () => {
  const r = recs(sup("genlitec"), 523).filter((x) => x.model === "BF4M2012");
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].power, { prime: { kW: 54, kVA: 68 }, standby: { kW: 60, kVA: 75 } });
  assert.deepEqual(r[0].powerFixed.map((f) => [f.level, f.unit, f.from, f.to]), [["prime", "kW", 60, 54], ["prime", "kVA", 75, 68], ["standby", "kW", 53, 60], ["standby", "kVA", 66, 75]]);
  assert.ok(src("genlitec", 523).includes("GPD68D6 (open type), GPD68S6 (silent type) powered by original DEUTZ diesel engine BF4M2012, with prime power 54KW/68KVA and standby power 60KW/75KVA."));
});

test("repower-gas n1001: rated 500 kW / 625 kVA (ô \"500/625 kw/kva\"), không lấy 660 kW của động cơ", () => {
  const rs = recs(sup("repower-gas"), 1001);
  assert.equal(rs.length, 2);
  for (const r of rs) { assert.deepEqual(r.power, { rated: { kW: 500, kVA: 625 } }, r.kind); assert.equal(r.powerFixed, undefined); }
});

test("ca âm depco: số bảng đổi → ngoại lệ không khớp, đọc như cũ; ô n2013 đã có số thì không điền", () => {
  const s = edit(sup("depco-power"), 2548, "| Prime output | 30kW/38kVA | Standby output | 33kW/41kVA", "| Prime output | 31kW/38kVA | Standby output | 33kW/41kVA");
  const r = recs(s, 2548).find((x) => x.genset === "DPK-DW-55" && x.kind === "engine");
  assert.equal(r.powerFixed, undefined);
  assert.deepEqual(r.power, { prime: { kW: 31, kVA: 38 }, standby: { kW: 33, kVA: 41 } });
  // n2013: bảng ghi đúng "44kVA" → bộ đọc ra số, dòng không còn y nguyên văn, không có dấu sửa.
  const s2 = edit(sup("depco-power"), 2013, "| Prime output | 32kW/40kVA | Standby output | 35kW/344kVA", "| Prime output | 32kW/40kVA | Standby output | 35kW/44kVA");
  const r2 = recs(s2, 2013).find((x) => x.genset === "DPK-DYM-44" && x.kind === "engine");
  assert.equal(r2.powerFixed, undefined);
});

test("ca âm genlitec: một ô nguồn đổi số → riêng ô đó giữ số đọc được, ô khác vẫn sửa", () => {
  const s = edit(sup("genlitec"), 523, "Standby Power: 53KW/66KVA", "Standby Power: 52KW/66KVA");
  const r = recs(s, 523).find((x) => x.model === "BF4M2012");
  assert.deepEqual(r.power.standby, { kW: 52, kVA: 75 });
  assert.deepEqual(r.powerFixed.map((f) => [f.level, f.unit]), [["prime", "kW"], ["prime", "kVA"], ["standby", "kVA"]]);
});

test("ca âm bộ đọc: hai số cùng một đơn vị (\"500/625 kw/kw\") không đọc thành cặp", () => {
  const s = edit(sup("repower-gas"), 1001, "| Rated power | 500/625 kw/kva", "| Rated power | 500/625 kw/kw");
  const r = recs(s, 1001).find((x) => x.kind === "engine");
  assert.deepEqual(r.power, { rated: { kW: 660 } }, "như trước khi sửa bộ đọc");
  // Đơn vị đảo thứ tự ("625/500 kva/kw") đọc theo thứ tự chữ ghi.
  const s2 = edit(sup("repower-gas"), 1001, "| Rated power | 500/625 kw/kva", "| Rated power | 625/500 kva/kw");
  assert.deepEqual(recs(s2, 1001).find((x) => x.kind === "engine").power, { rated: { kW: 500, kVA: 625 } });
});
