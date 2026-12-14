// node --test suppliers/*.test.mjs — điện áp tổ máy ở bước chọn và chấm (dien-ap-hsmt, Khoa duyệt 15/12/2026; câu C3 của
// cau-hoi/cau-cu-loc.md nhánh dieu-phoi): máy ghi điện áp khớp HSMT xếp trên máy lệch, lệch không loại; HSMT không nêu / dòng không ghi:
// không cộng không trừ; 380 ↔ 400 ↔ 415 V cùng mức (≤ 10 %, như currentChecks); điện áp của tổ máy / đầu phát, không của động cơ.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, voltNeedOf, rowVoltsOf, voltFitOf, voltChecks, scoreOf, voltPoints } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const fit = (need, u) => voltFitOf(need, rowVoltsOf(u))?.fit ?? null;
const V380 = { phase: 3, volts: [380] }, V220 = { phase: 1, volts: [220] };

test("voltNeedOf: điện áp của tổ máy, không của ắc quy / ổn định / ATS / cáp", () => {
  assert.deepEqual(voltNeedOf("Điện áp: 220/380V", 3)?.volts, [380]);
  assert.deepEqual(voltNeedOf("Điện áp định mức: 380V/220V ± 5%", null)?.volts, [380]);
  assert.deepEqual(voltNeedOf("Điện áp: 230/400 V\nĐiện áp: 380 V", 3)?.volts, [380, 400]);
  assert.deepEqual(voltNeedOf("Máy 250 kVA: Điện áp: 400 & 440 VAC, 200 & 220 VAC", 3)?.volts, [400, 440]);
  assert.deepEqual(voltNeedOf("Điện áp: 220V", 1), { phase: 1, volts: [220], quote: "Điện áp: 220V" });
  for (const t of ["Dao động điện áp: ≤ ±1% (400 V)", "Điện áp ắc quy: 12V", "Điện áp khởi động 24 VDC", "Tủ ATS: điện áp 220/380VAC", "Cáp điện: điện áp 0,6/1 kV",
    "Ổn áp 3 pha: Dải điện áp đầu vào 260V ~ 430V", "Tần số 50 Hz", "Điện áp 4000/230V, 50Hz"]) assert.equal(voltNeedOf(t, 3), null, t);
  // Hai mức khác nhau (380 và 480 V): không chấm
  assert.equal(voltNeedOf("Điện áp: 380 V\nĐiện áp: 480 V", 3), null);
  // hintsOf mang điện áp HSMT
  assert.deepEqual(hintsOf("Chương V. Yêu cầu kỹ thuật\nĐiện áp: 3 pha 380/220V").volt?.volts, [380]);
  assert.equal(hintsOf("Chương V. Yêu cầu kỹ thuật\nCông suất 100 kVA").volt, undefined);
});

test("rowVoltsOf + voltFitOf: hai bản điện áp của một tổ máy westinpower, các cách ghi của NCC", () => {
  assert.equal(fit(V380, { setVolt: "220/127V" }), "off");        // TP1100TS bản 127/220 V
  assert.equal(fit(V380, { setVolt: "380/220V" }), "match");
  for (const v of ["400/230", "230V/400V", "415V", "380~415", "220-480", "380/400/415V", "220/380V; 230/400V; 240/415V", "120/208V, 127/220V, 220/380V, 254/440V", "400/230 V, 50 Hz, 1500 rpm"])
    assert.equal(fit(V380, { specs: [{ key: "voltage", value: v }] }), "match", v);
  for (const v of ["440/254", "480V", "127/220V;255/440V", "3300V", "277/480"]) assert.equal(fit(V380, { specs: [{ key: "voltage", value: v }] }), "off", v);
  // Không biết mức của hệ ba pha: không so
  for (const v of ["230V", "120/240", "220V / 50Hz"]) assert.equal(fit(V380, { specs: [{ key: "voltage", value: v }] }), null, v);
  assert.equal(fit(V380, { specs: [] }), null);
  assert.equal(fit(null, { setVolt: "380/220V" }), null);
  // Ô tiêu đề của bảng ghi điện áp; ô dính số khác thì không đọc
  assert.equal(fit(V380, { header: ["| Model | 50HZ PF=0.8 400/230V 3Phase 4Wire |"] }), "match");
  assert.equal(fit(V380, { header: ["| Model | 50HZPF=0.8400/230V3Phase4Wire |"] }), null);
  // Một pha: điện áp pha
  assert.equal(fit(V220, { specs: [{ key: "voltage", value: "230V" }] }), "match");
  assert.equal(fit(V220, { specs: [{ key: "voltage", value: "120V" }] }), "off");
});

// candidates: hai NCC cùng động cơ / đầu phát, một ghi 380/220 V, một 127/220 V, một không ghi.
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | Voltage |";
const sup = (id, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [H], rows }] });
const list = [
  sup("dung", ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 380/220V |"]),
  sup("lech", ["| b-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 220/127V |"]),
  sup("trong", ["| c-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | - |"]),
];
const free = (text) => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const run = (hints) => candidates(C.build(list), { value: 700, unit: "kVA" }, hints, { suppliers: list });
const scoreOfId = (r, id) => r.all.find((x) => x.u.supplierId === id)?.score;

test("candidates: khớp +, lệch −, không ghi 0; lệch không loại", () => {
  const P = voltPoints();
  assert.ok(P > 0 && P < 10, "mức nhỏ hơn nửa điểm nhỏ nhất của một thông số đạt (20)");
  const r = run(free("Điện áp: 3 pha 380/220V")), base = run(free("Công suất 750 kVA"));
  assert.equal(scoreOfId(r, "dung") - scoreOfId(base, "dung"), P);
  assert.equal(scoreOfId(r, "lech") - scoreOfId(base, "lech"), -P);
  assert.equal(scoreOfId(r, "trong"), scoreOfId(base, "trong"));
  assert.deepEqual(r.dropped.map((d) => d.u.supplierId), []);
  assert.ok(r.all.find((x) => x.u.supplierId === "lech").why.some((w) => /lệch HSMT 380 V/.test(w)));
  // HSMT không nêu điện áp: không đổi điểm
  for (const id of ["dung", "lech", "trong"]) assert.equal(scoreOfId(run(free("Công suất 750 kVA")), id), scoreOfId(base, id));
});

test("candidates: khớp điện áp không vượt dòng đạt thêm một thông số (IP23 +20)", () => {
  const two = [sup("dung", ["| a-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 380/220V |"]), sup("lech", ["| b-1 | 750 | 600 | 6M33G825/5 | S5L1D-H41 | 220/127V |"])];
  const r = candidates(C.build(two), { value: 700, unit: "kVA" }, free("Điện áp: 380/220V"), { suppliers: two });
  const d = scoreOfId(r, "dung") - scoreOfId(r, "lech");
  assert.ok(d > 0 && d < 20, `chênh ${d}`);
});

test("voltChecks: lệch → chưa rõ (không loại); cùng mức / không ghi → giữ như cũ; idempotent", () => {
  const reqs = [{ item: "Điện áp", code: "voltage", requirement: "380/220V, 3 pha", quote: "Điện áp: 380/220V", part: "genset", level: "core" }];
  const mk = () => ({ checks: [{ item: "Điện áp", status: "confirm", confirm: "order", requirement: "380/220V" }] });
  // Cùng mức (400/230 ↔ 380/220): "đạt" chỉ do stdChecks khi dòng ghi đúng số HSMT; ở đây giữ "xác nhận khi đặt hàng"
  const ok = voltChecks(mk(), reqs, { line: "| a-1 | 400/230V |", specs: [{ key: "voltage", value: "400/230V" }] });
  assert.deepEqual(ok, mk());
  const off = voltChecks(mk(), reqs, { line: "| b-1 | 220/127V |", specs: [{ key: "voltage", value: "220/127V" }] });
  assert.equal(off.checks[0].status, "unclear");
  assert.ok(off.checks[0].voltRule && /lệch/.test(off.checks[0].note));
  // Cấu hình lệch xếp sau cấu hình khớp (một điểm còn mở)
  const s = (c) => scoreOf(c, reqs).join(",");
  assert.ok(s(ok) < s(off));
  // Không ghi điện áp: không đụng
  const none = voltChecks(mk(), reqs, { line: "| c-1 |", specs: [] });
  assert.equal(none.checks[0].status, "confirm");
  // Lượt sau dòng không còn ghi: trả về "xác nhận khi đặt hàng"
  const back = voltChecks(structuredClone(off), reqs, { line: "| c-1 |", specs: [] });
  assert.equal(back.checks[0].status, "confirm");
  assert.ok(!back.checks[0].voltRule);
  // Check agent chấm đạt giữ nguyên
  const agent = voltChecks({ checks: [{ item: "Điện áp", status: "met" }] }, reqs, { line: "| b-1 |", specs: [{ key: "voltage", value: "220/127V" }] });
  assert.equal(agent.checks[0].status, "met");
  // Chạy lại cùng dòng: y như lần đầu
  assert.deepEqual(voltChecks(structuredClone(off), reqs, { line: "| b-1 | 220/127V |", specs: [{ key: "voltage", value: "220/127V" }] }), off);
});
