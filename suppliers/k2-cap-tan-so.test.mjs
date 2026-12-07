// node --test suppliers/k2-cap-tan-so.test.mjs — K2 (k2-cap-tan-so, Khoa 02/12/2026 "đọc cặp theo dòng tần số = luật mới, PR riêng"):
// bảng nhãn nhiều model (strict) mà dòng tần số / tốc độ ghi HAI ô mỗi model (50 / 60 Hz): dòng công suất / tốc độ / tiêu hao có đúng
// 2 ô mỗi model → mỗi model lấy ô 50 Hz của cặp mình. Kèm changchai n2002 dòng điện lệch một cột (CHANGCHAI_COT). Số đúng theo ô nguồn
// trong suppliers/sources (genlitec/166.md, xinhengxin-fujian/104.md, yongcai-elecmama/135.md, cameo-power/124.md, changchai/2002.md).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/conversions.js";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const recs = (id, n) => C.fromSupplier(sup(id)).filter((r) => r.n === n && r.kind === "engine");
const one = (id, n, model) => recs(id, n).find((r) => r.model === model);
const val = (r, k) => (r?.specs || []).filter((x) => x.key === k).map((x) => x.value);
const rows = (s, n) => s.specTables.filter((t) => t.n === n).flatMap((t) => [...(t.header || []), ...(t.rows || [])]).map((x) => x.trim());

test("nguồn còn y chữ các dòng đã đối chiếu", () => {
  const want = {
    "genlitec:166": ["| GENERATOR | Frequency (Hz) | 50 | 60 | 50 | 60 | 50 | 60", "| Max. Output (KW) | 10.5 | 11.5 | 11.5 | 12.5 | 15.5 | 16.5", "| Speed (RPM) | 3000 | 3600 | 3000 | 3600 | 3000 | 3600"],
    "xinhengxin-fujian:104": ["| Frequency (Hz) | 50 | 60 | 50 | 60", "| Rated output(KW) | 6 | 6.5 | 7 | 7.5", "| Engine Speed (rpm) | 3000 | 3600 | 3600 | 3000"],
    "yongcai-elecmama:135": ["| Standby Power Output (kw) | 10 | 12 | 11 | 13.2 | 14 | 17 | 17 | 20", "| Rated Speed (r/min) | 1500 | 1800 | 1500 | 1800 | 1500 | 1800 | 1500 | 1800"],
    "cameo-power:124": ["| Fuel consumption (L/h) | ≤2.8 | ≤3.1 | ≤3.5 | ≤4.2 | ≤3.8 | ≤4.5 | ≤4.0 | ≤4.7 | ≤5.1 | ≤5.8"],
    "changchai:2002": ["| 额定电流A) | 14.4 | 17.3 | 23.1 | 28.9"],
  };
  for (const [k, ls] of Object.entries(want)) { const [id, n] = k.split(":"); const r = rows(sup(id), +n); for (const l of ls) assert.ok(r.includes(l), `${k}: ${l}`); }
});

test("genlitec n166 / n168: mỗi động cơ lấy công suất + tốc độ ô 50 Hz của cặp mình", () => {
  for (const n of [166, 168]) {
    for (const [m, kw] of [["DE2V920 (2V88)", 10.5], ["DE2V1000 (2V92)", 11.5], ["DE2V1250 (2V95)", 15.5]]) {
      const r = one("genlitec", n, m);
      assert.ok(r, `${n} ${m}`);
      assert.equal(r.power?.rated?.kW, kw, `${n} ${m} kW`);
      assert.deepEqual(val(r, "speed"), ["3000"], `${n} ${m} speed`);
    }
  }
});

test("xinhengxin n104: công suất 50 Hz (192F 6, 195F 7); dòng tốc độ '3000 | 3600 | 3600 | 3000' trái cặp tần số → không đọc", () => {
  assert.equal(one("xinhengxin-fujian", 104, "192F").power?.rated?.kW, 6);
  assert.equal(one("xinhengxin-fujian", 104, "195F").power?.rated?.kW, 7);
  for (const m of ["192F", "195F"]) assert.deepEqual(val(one("xinhengxin-fujian", 104, m), "speed"), [], m);
});

test("yongcai n135 / n143: standby 50 Hz (1500 r/min) theo cặp tốc độ, không có dòng tần số", () => {
  for (const n of [135, 143]) for (const [m, kw] of [["QC380D", 10], ["QC385D", 11], ["QC480D", 14], ["N485D", 17]]) {
    const r = recs("yongcai-elecmama", n).find((x) => x.model === m && !x.genset);
    assert.ok(r, `${n} ${m}`);
    assert.equal(r.power?.standby?.kW, kw, `${n} ${m}`);
    assert.deepEqual(val(r, "speed"), ["1500"], `${n} ${m} speed`);
  }
});

test("cameo n124: tiêu hao 10 ô / 5 model theo cặp 50 / 60 → ô 50 Hz", () => {
  for (const [m, f] of [["CP1103FE", "≤2.8"], ["2V88B", "≤3.5"], ["292FE", "≤3.8"], ["294FE", "≤4.0"], ["2V98FE", "≤5.1"]]) assert.deepEqual(val(one("cameo-power", 124, m), "fuel"), [f], m);
});

test("bison n113 (5 ô / 3 model, không đủ cặp) vẫn không đọc", () => {
  for (const m of ["HP186FAE", "HP188FAE", "1100F"]) assert.equal(one("bison-zhejiang", 113, m)?.power ?? null, null, m);
});

test("ca âm: dòng tần số có một cặp không phải 50 / 60 → không ghép cặp (bảng như trước: không đọc)", () => {
  const s = sup("genlitec");
  for (const t of s.specTables) if (t.n === 166) for (const k of ["header", "rows"]) if (t[k]) t[k] = t[k].map((x) => x.replace("| GENERATOR | Frequency (Hz) | 50 | 60 | 50 | 60 | 50 | 60", "| GENERATOR | Frequency (Hz) | 50 | 60 | 50 | 50 | 50 | 60"));
  const r = C.fromSupplier(s).find((x) => x.n === 166 && x.kind === "engine" && x.model === "DE2V920 (2V88)");
  assert.ok(r);
  assert.equal(r.power, null);
  assert.deepEqual(val(r, "speed"), []);
});

test("changchai n2002: dòng điện của chính cột model (ZN390 14.4, ZN485 17.3, 7N490B 23.1); 4L68 không thêm", () => {
  for (const [m, a] of [["ZN390", "14.4"], ["ZN485", "17.3"], ["7N490B", "23.1"]]) assert.deepEqual(val(one("changchai", 2002, m), "current"), [a], m);
  assert.deepEqual(val(one("changchai", 2002, "4L68"), "current"), []);
});
