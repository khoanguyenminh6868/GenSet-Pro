// node --test suppliers/buoc-3-to-doc.test.mjs — hạng 7 "tờ dọc" (buoc-3-to-doc; kiểm kê nghiem-thu/buoc-3-bo-cuc-chua-doc.md
// nhánh dieu-phoi, họ V3): dòng "Model" trơ thứ hai của tờ dọc một máy là ĐỘNG CƠ chỉ khi mã nằm trong `V_SECOND_ENGINE` (danh
// sách đóng theo NCC; mỗi mã đã là khoá động cơ của NCC KHÁC trong cn/, test dưới kiểm bằng build()). Dòng nguyên văn ở
// suppliers/fixtures/to-doc.json (chép từ suppliers/cn; test kiểm chúng vẫn có trong cn/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const FX = JSON.parse(fs.readFileSync(path.join(ROOT, "fixtures", "to-doc.json"), "utf8"));
const fx = (id, n) => FX.find((x) => x.supplierId === id && x.n === n);
const sheet = (id, n, over = {}) => { const x = fx(id, n); return { id: over.id || id, country: "CN", sources: [], specTables: [{ n, title: x.title, header: x.header, rows: over.rows || x.rows }] }; };
const read = (s) => { const notes = []; return { r: C.fromSupplier(s, notes), notes }; };
const V = (o) => o.sheet === "bảng dọc";

test("fixture: dòng nguyên văn vẫn có trong suppliers/cn", () => {
  for (const x of FX) {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", x.supplierId + ".json"), "utf8"));
    assert.ok(s.specTables.some((t) => t.n === x.n && JSON.stringify(t.rows) === JSON.stringify(x.rows) && JSON.stringify(t.header || []) === JSON.stringify(x.header)), `${x.supplierId} n${x.n} đổi chữ`);
  }
});

test("astra n102: '| Model | WP6D152E200' sau model tổ máy là động cơ; 'Rated Power' không là mức, chỉ đọc standby", () => {
  const { r } = read(sheet("astra-fuan", 102));
  assert.deepEqual(r.map((o) => [o.kind, o.genset, o.model, o.sheet]), [["engine", "AS165W", "WP6D152E200", "bảng dọc"]]);
  // "| Rated Power (kW/kVA) | 120/150" bỏ; "| Standby Power (kW/kVA) | 132/165" đọc.
  assert.deepEqual(r[0].power, { standby: { kW: 132, kVA: 165 } });
  assert.deepEqual(r[0].makes, []); // bảng không ghi hãng, tên trang chỉ có "ASTRA": không đoán theo họ mã WP
  assert.equal(r[0].freq, 50);
  // Thông số dưới dòng động cơ là của động cơ: "| Bore × Stroke (mm) | 105*130", "| Displacement | 6.75L".
  assert.deepEqual(r[0].specs.filter((x) => ["bore", "disp"].includes(x.key)).map((x) => x.value), ["105*130", "6.75L"]);
});

test("kubota n104: '| Model | - | V2203' là động cơ; 'Continuous Rated Output' dưới nó không là công suất tổ máy", () => {
  const { r } = read(sheet("kubota-japan", 104));
  assert.deepEqual(r.map((o) => [o.kind, o.genset, o.model]), [["engine", "SQ-3200", "V2203"]]);
  // "| Standby Output | kVA (kW) | 22.0 (17.6)" / "| Prime Output | kVA (kW) | 20.0 (16.0)"
  assert.deepEqual(r[0].power, { prime: { kVA: 20, kW: 16 }, standby: { kVA: 22, kW: 17.6 } });
  assert.ok(!JSON.stringify(r[0].power).includes("19.4"), "Continuous Rated Output của động cơ không vào công suất");
});

test("dingbo n102: mã động cơ trong danh sách nhưng tổ máy chỉ ghi 'Rated Power': không ra gì, 'Prime Power 354kW' của động cơ không lấy", () => {
  const { r, notes } = read(sheet("dingbo", 102));
  assert.equal(r.length, 0);
  assert.ok(notes.some((x) => x.reason === "bảng dọc: không có công suất prime / standby ghi rõ ở phần tổ máy"));
});

test("kubota n106 Z482 (không NCC nào khác có khoá): đọc nhờ quyết định Khoa 25/11 (tên trang 'Kubota' là hãng, chỉ n trong danh sách)", () => {
  const { r } = read(sheet("kubota-japan", 106));
  assert.deepEqual(r.map((o) => [o.kind, o.genset, o.model]), [["engine", "GL-6000", "Z482"]]);
  assert.deepEqual(r[0].makes, [{ name: "Kubota", via: "tên trang" }]);
  // n khác danh sách (cùng NCC, cùng dòng): vẫn là hai model, không ra gì
  const x = fx("kubota-japan", 106), notes = [];
  const other = C.fromSupplier({ id: "kubota-japan", country: "JP", sources: [], specTables: [{ n: 999, title: x.title, header: x.header, rows: x.rows }] }, notes);
  assert.equal(other.length, 0);
  assert.ok(notes.some((y) => y.reason === "bảng dọc: bảng ghi từ hai model tổ máy trở lên" && /Z482/.test(y.detail)));
  // tên trang không ghi Kubota: vẫn đọc mã (n trong danh sách) nhưng KHÔNG hãng, có note
  const n2 = [], noTitle = C.fromSupplier({ id: "kubota-japan", country: "JP", sources: [], specTables: [{ n: 106, title: "GL-6000 | GL Series | 50Hz | Products", header: x.header, rows: x.rows }] }, n2);
  assert.deepEqual(noTitle.map((o) => [o.model, o.makes]), [["Z482", []]]);
  assert.ok(n2.some((y) => /tên trang không ghi hãng/.test(y.reason)));
});

test("danh sách theo NCC: cùng dòng ở NCC khác không đọc; dòng Model thứ hai đứng TRƯỚC model tổ máy không đọc", () => {
  assert.equal(read(sheet("astra-fuan", 102, { id: "khac" })).r.length, 0);
  const rows = fx("astra-fuan", 102).rows, eng = rows.find((l) => /WP6D152E200/.test(l));
  // Dòng động cơ chuyển lên đầu: model đầu tiên là WP6D152E200 (thành model tổ máy), không có tổ máy → không đọc.
  assert.equal(read(sheet("astra-fuan", 102, { rows: [eng, ...rows.filter((l) => l !== eng)] })).r.filter(V).length, 0);
});

test("toàn bộ cn/: mỗi mã của V_SECOND_ENGINE là khoá động cơ của NCC KHÁC; bản ghi mới chỉ ở bảng chưa cho bản ghi khác", () => {
  const dir = path.join(ROOT, "cn");
  const S = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const b = C.build(S);
  const eng = new Map(b.engines.map((e) => [e.key.replace(/^.*\|/, ""), new Set(e.suppliers)]));
  const ids = new Set(C.V_SECOND_ENGINE.map((x) => x.supplierId));
  for (const x of C.V_SECOND_ENGINE) for (const code of x.codes.split(" ")) {
    // Mục `titleMake` (kubota Z482 / D1005 / V1305, Khoa 25/11/2026) kiểm bằng hãng ở tên trang của từng n, không bằng NCC khác.
    if (x.titleMake) {
      const s = S.find((y) => y.id === x.supplierId), ts = s.specTables.filter((t) => x.n.includes(t.n));
      assert.equal(new Set(ts.map((t) => t.n)).size, x.n.length, `${x.supplierId}: có n trong danh sách không còn bảng`);
      for (const t of ts) assert.ok(new RegExp(`\\b${x.titleMake}\\b`, "i").test(t.title), `${x.supplierId} n${t.n}: tên trang không ghi ${x.titleMake}`);
      continue;
    }
    const sup = eng.get(C.keyOf(code)) || new Set();
    // Ca tường minh (cào lại 15 NCC, Khoa 12/12/2026 "nhận bản mới cả khi model cũ biến mất"): elitech n162 EPS8KBA-3S nay ghi D1105,
    // NCC khác duy nhất có D722 không còn; mục kubota-japan (trang Kubota Nhật) giữ, điều phối 12/12/2026 duyệt bỏ qua riêng mã này.
    if (x.supplierId === "kubota-japan" && code === "D722" && [...sup].every((y) => y === x.supplierId)) continue;
    assert.ok([...sup].some((y) => y !== x.supplierId), `${x.supplierId} ${code}: không NCC nào khác có khoá động cơ này`);
  }
  let n = 0;
  for (const s of S.filter((s) => ids.has(s.id))) {
    const r = C.fromSupplier(s);
    for (const o of r.filter(V)) {
      n++;
      assert.ok(!r.some((y) => !V(y) && y.table === o.table), `${s.id} n${o.n}: bảng đã cho bản ghi khác`);
      assert.ok(o.power && (o.power.prime || o.power.standby) && !o.power.rated, `${s.id} n${o.n}: phải có prime / standby`);
    }
  }
  assert.ok(n >= 60, `bản ghi tờ dọc của astra / kubota / dingbo: ${n}`);
});
