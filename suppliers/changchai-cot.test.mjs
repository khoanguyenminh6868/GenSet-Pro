// node --test suppliers/changchai-cot.test.mjs — changchai n2002 / n2003 (Khoa 02/12/2026, đo lượt 17, `CHANGCHAI_COT` trong web/catalog.js):
// bảng dọc mà dòng "发动机 | 柴油机型号" có hai ô nhãn còn dòng số liệu một ô nhãn đọc lệch một cột. Dòng thật trong suppliers/cn
// (test kiểm nguồn còn y chữ); số đúng theo chính ô nguồn trong sources/changchai/2002.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/conversions.js";
import "../web/catalog.js";
import "../web/spec-norm.js";

const C = globalThis.GenbidCatalog;
const sup = JSON.parse(fs.readFileSync(new URL("./cn/changchai.json", import.meta.url), "utf8"));
const eng = (n, model) => C.fromSupplier(sup).find((r) => r.n === n && r.kind === "engine" && r.model === model);
const val = (r, k) => (r?.specs || []).filter((x) => x.key === k).map((x) => x.value);

test("nguồn n2002 / n2003 còn y chữ các dòng đã đối chiếu", () => {
  const rows = (n) => sup.specTables.filter((t) => t.n === n).flatMap((t) => [...(t.header || []), ...(t.rows || [])]).map((x) => x.trim());
  for (const l of ["| 发动机 | 柴油机型号 | ZN390 | ZN485 | 7N490B | 4L68", "| 缸数-缸径×行程(mm | 3-90×95 | 4-85×95 | 4-90×100 | 4-95x100", "| 排量(L) | 1.813 | 2.156 | 2.545 | 2.834", "| 润滑油容量(L) | 3.5 | 6.2 | 6.5 | 7"]) assert.ok(rows(2002).includes(l), l);
  assert.ok(rows(2003).includes("| 柴油机型号 | 4G33 | 4G33TC | 4G33TCl | 4G33V16 | 4H11 | 4H11V16"));
});

test("n2002: ZN390 / ZN485 / 7N490B lấy số của chính cột model (7N490B: bỏ bore vì ô nguồn 4-90×100 không viết lại được bằng fixspec)", () => {
  const want = { ZN390: ["3", "90 × 95", "1.813", "3.5"], ZN485: ["4", "85 × 95", "2.156", "6.2"], "7N490B": ["4", null, "2.545", "6.5"] };
  for (const [m, [cyl, bore, disp, oil]] of Object.entries(want)) {
    const r = eng(2002, m);
    assert.ok(r, m);
    assert.deepEqual(val(r, "cyl"), [cyl], `${m} cyl`);
    assert.deepEqual(val(r, "bore"), bore ? [bore] : [], `${m} bore`);
    assert.deepEqual(val(r, "disp"), [disp], `${m} disp`);
    assert.deepEqual(val(r, "oil"), [oil], `${m} oil`);
    const [b, s] = (bore || { ZN390: "", "7N490B": "90 × 100" }[m] || "90 × 100").split(" × ").map(Number);
    assert.ok(Math.abs(Number(cyl) * Math.PI / 4 * b * b * s / 1e6 - Number(disp)) / Number(disp) < 0.005, `${m} hình học`);
  }
});

test("n2002: 4L68 không có số đọc nên không thêm số nào; n2003: chỉ 4G33 (model đứng đầu) giữ số, 4G33TC bỏ cả bốn, 4G33TCl bỏ dầu", () => {
  assert.deepEqual(["cyl", "bore", "disp", "oil"].map((k) => val(eng(2002, "4L68"), k)), [[], [], [], []]);
  const a = eng(2003, "4G33");
  assert.deepEqual(["cyl", "bore", "disp", "oil"].map((k) => val(a, k)), [["4"], ["95 × 115"], ["3.26"], ["9"]]);
  assert.deepEqual(["cyl", "bore", "disp", "oil"].map((k) => val(eng(2003, "4G33TC"), k)), [[], [], [], []]);
  assert.deepEqual(val(eng(2003, "4G33TCL"), "oil"), []);
});

test("changchai-n2002 (Khoa 07/12/2026): công suất, model tổ máy lệch cột bị bỏ; điện áp ZN390 bỏ; số khác giữ", () => {
  const rows = sup.specTables.filter((t) => t.n === 2002).flatMap((t) => [...(t.header || []), ...(t.rows || [])]).map((x) => x.trim());
  for (const l of ["| 机组型号 | CC12M | CC15M | CC15MS | CC20M | CC20MS | CC25M", "| 备用功率(Kva) | 13 | 18 | 22 | 28", "| 额定功率((Kw) | 10 | 12 | 16 | 20", "| 备用功率(Kw) | 11 | 13 | 18 | 22", "| 额定电压(V) | 400/ | 230"]) assert.ok(rows.includes(l), l);
  assert.ok(rows.includes("| 机组参数 | 额定功率(Kva) | 12 | 15 | 20 | 25"));
  // Tên tổ máy gán theo kVA (Khoa 07/12/2026 "gán ngoại lệ cho ca này"): CCnnM = nn kVA ở cột của động cơ; cột có hai tên → hai bản ghi.
  const all = C.fromSupplier(sup).filter((r) => r.n === 2002 && r.kind === "engine");
  assert.deepEqual(all.map((r) => `${r.model}:${r.genset}`), ["ZN390:CC12M", "ZN485:CC15M", "ZN485:CC15MS", "7N490B:CC20M", "7N490B:CC20MS", "4L68:CC25M"]);
  for (const r of all) assert.equal(r.power, null, `${r.model} power`);
  const z = all.filter((r) => r.model === "ZN485");
  assert.deepEqual(z[0].specs, z[1].specs, "hai tên cùng cột: cùng số");
  assert.deepEqual(val(eng(2002, "ZN390"), "voltage"), []);
  assert.deepEqual(val(eng(2002, "ZN390"), "current"), ["14.4"]);
  assert.deepEqual(val(eng(2002, "ZN390"), "noise"), ["86 ≤69"]);
  // `other` (dòng "| 发电机 | 额定容量(Kw) | 10/11 | …" có hai ô nhãn như dòng động cơ) đúng cột, giữ.
  assert.deepEqual(["ZN390", "ZN485", "7N490B", "4L68"].map((m) => eng(2002, m).other), ["10/11", "12/13", "16/18", "20/22"]);
});

test("setgenset chỉ gán khi model tổ máy đọc được đúng là `from` (đọc khác → giữ như đọc)", () => {
  const edited = JSON.parse(JSON.stringify(sup));
  for (const t of edited.specTables) if (t.n === 2002) t.header = (t.header || []).map((x) => x.replace("CC15M | CC15MS", "CC15X | CC15MS"));
  const recs = C.fromSupplier(edited);
  assert.equal(recs.find((x) => x.n === 2002 && x.kind === "engine" && x.model === "ZN390").genset, "CC15X");
  assert.equal(recs.find((x) => x.n === 2002 && x.kind === "engine" && x.model === "ZN485").genset, "CC15M");
});

test("ca âm: nguồn đổi chữ dòng thì ngoại lệ tự hết (không dòng nào khớp → số đọc như cũ)", () => {
  const edited = JSON.parse(JSON.stringify(sup));
  for (const t of edited.specTables) if (t.n === 2002) t.rows = (t.rows || []).map((x) => x.replace("| 发动机 | 柴油机型号 | ZN390", "| 发动机 | 柴油机型号 | ZN390 |"));
  const r = C.fromSupplier(edited).find((x) => x.n === 2002 && x.kind === "engine" && x.model === "ZN390");
  assert.ok(r);
  assert.deepEqual(val(r, "cyl"), ["4"]);
});
