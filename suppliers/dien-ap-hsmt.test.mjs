// node --test suppliers/*.test.mjs — điện áp tổ máy ở bước chọn và chấm (dien-ap-hsmt, Khoa duyệt 15/12/2026; câu C3 của
// cau-hoi/cau-cu-loc.md nhánh dieu-phoi): máy ghi điện áp khớp HSMT xếp trên máy lệch, lệch không loại; HSMT không nêu / dòng không ghi:
// không cộng không trừ; 380 ↔ 400 ↔ 415 V cùng mức (nhóm cố định, dien-ap-nhom.test.mjs); điện áp của tổ máy / đầu phát, không của động cơ.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, voltNeedOf, rowVoltsOf, voltFitOf, voltChecks, scoreOf, voltPoints, rowPhaseOf, sizesOf, runsOf, capacity } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const fit = (need, u) => voltFitOf(need, rowVoltsOf(u), rowPhaseOf(u)?.phase ?? null)?.fit ?? null;
const V380 = { phase: 3, volts: [380] }, V220 = { phase: 1, volts: [220] };

test("voltNeedOf: điện áp của tổ máy, không của ắc quy / ổn định / ATS / cáp", () => {
  assert.deepEqual(voltNeedOf("Điện áp: 220/380V", 3)?.volts, [380]);
  assert.deepEqual(voltNeedOf("Điện áp định mức: 380V/220V ± 5%", null)?.volts, [380]);
  assert.deepEqual(voltNeedOf("Điện áp: 230/400 V\nĐiện áp: 380 V", 3)?.volts, [380, 400]);
  // "400 & 440 VAC": hai mức khác nhóm (440 V riêng, dien-ap-nhom Khoa 15/12/2026) → không chấm (trước: lệch 10 % nên cùng mức)
  assert.equal(voltNeedOf("Máy 250 kVA: Điện áp: 400 & 440 VAC, 200 & 220 VAC", 3), null);
  assert.deepEqual(voltNeedOf("Điện áp: 380/400/415 V", 3)?.volts, [380, 400, 415]);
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

// Soát #1717 D1 (Khoa duyệt 15/12/2026, cau-hoi/soat-1695-1716-1717.md C2): HSMT một pha, dòng chỉ ghi điện áp của HỆ ba pha không khớp, trừ khi
// chính dòng có căn cứ một pha; không rõ pha → không so (0 điểm).
test("D1: HSMT một pha — hệ ba pha '400/230 V' chỉ khớp khi dòng có căn cứ một pha", () => {
  const v = (value, extra = {}) => ({ specs: [{ key: "voltage", value }], ...extra });
  for (const s of ["400/230V", "415/240V", "220/380V", "127/220V", "230V/400V", "380-415V", "400/230 V, 50 Hz"]) assert.equal(fit(V220, v(s)), null, s);
  // Ô ghi một mình điện áp một pha / dải một pha: khớp như cũ (không cần căn cứ pha)
  for (const s of ["230V", "220V", "240V", "220-240V", "220~240 V", "230V; 400/230V"]) assert.equal(fit(V220, v(s)), "match", s);
  assert.equal(fit(V220, v("110V")), "off");
  // Dòng có căn cứ một pha (tiêu đề bảng "Single phase"): hệ "400/230" so qua điện áp pha như cũ
  const one = { header: ["| Model | Single phase |"] };
  assert.equal(rowPhaseOf(v("400/230V", one))?.phase, 1);
  assert.equal(fit(V220, v("400/230V", one)), "match");
  assert.equal(fit(V220, v("127/220V", one)), "match");
  // Căn cứ ba pha: không so qua điện áp pha (pha lệch đã bị luật số pha trừ −600)
  assert.equal(fit(V220, v("400/230V", { header: ["| Model | 3 Phase |"] })), null);
  // Ca ngược: HSMT ba pha không đổi — "400/230" khớp 380 V dù dòng có / không có căn cứ pha
  assert.equal(fit(V380, v("400/230V")), "match");
  assert.equal(fit(V380, v("400/230V", one)), "match");
  assert.equal(fit(V380, v("230V")), null);
});

test("D1: candidates — gói một pha không cộng cho dòng chỉ ghi hệ ba pha", () => {
  const rows = [sup("he3", ["| a-1 | 10 | 8 | 3TNV88 | S0L1 | 400/230V |"]), sup("mot", ["| b-1 | 10 | 8 | 3TNV88 | S0L1 | 230V |"]), sup("trong", ["| c-1 | 10 | 8 | 3TNV88 | S0L1 | - |"])];
  const go = (t) => candidates(C.build(rows), { value: 10, unit: "kVA" }, free(t), { suppliers: rows });
  const r = go("Điện áp: 220V, 1 pha"), base = go("Máy 1 pha");
  assert.equal(r.all.length, 3);
  assert.equal(scoreOfId(r, "he3"), scoreOfId(base, "he3"));                  // không cộng, không trừ
  assert.equal(scoreOfId(r, "mot") - scoreOfId(base, "mot"), voltPoints());   // "230V" một mình vẫn khớp
  assert.equal(scoreOfId(r, "trong"), scoreOfId(base, "trong"));
  assert.ok(!r.all.find((x) => x.u.supplierId === "he3").why.some((w) => /khớp HSMT|lệch HSMT/.test(w)));
});

// Soát #1717 D2: gói nhiều cỡ — điện áp cần theo pha cuối và chữ của hạng mục, không theo cả gói.
test("D2: hạng mục một pha của gói nhiều cỡ không nhận điện áp ba pha của hạng mục khác", () => {
  const text = ["Chương V. Yêu cầu kỹ thuật",
    "Mục 1 - Máy phát điện 15 kVA 1 pha: Công suất liên tục ≥ 15 kVA; Điện áp 240V, 1 pha; tần số 50Hz",
    "Mục 2 - Máy phát điện 100 kVA 3 pha: Công suất liên tục ≥ 100 kVA; Điện áp 416/240V, 3 pha; tần số 50Hz"].join("\n");
  const name = "Mua máy phát điện", runs = runsOf(sizesOf(["15 kVA, 100 kVA", name], name, text), text, () => capacity([name]));
  const by = Object.fromEntries(runs.map((r) => [r.cap.value, hintsOf(text, "", r.sizing)]));
  assert.equal(by[15].phase, 1);
  assert.deepEqual([by[15].volt?.phase, by[15].volt?.volts], [1, [240]]);     // trước: 3 pha 416 V
  assert.equal(by[100].phase, 3);
  assert.deepEqual([by[100].volt?.phase, by[100].volt?.volts], [3, [416]]);   // ca ngược: hạng mục ba pha giữ
  // Hạng mục không gắn điện áp nào của chính nó, dòng điện áp thuộc hạng mục khác: không nhận
  const t2 = ["Chương V. Yêu cầu kỹ thuật", "Mục 1 - Máy phát điện 2500 kVA: Công suất liên tục ≥ 2500 kVA; Điện áp 6300V, 3 pha",
    "Mục 2 - Máy phát điện 750 kVA: Công suất liên tục ≥ 750 kVA; 3 pha"].join("\n");
  const r2 = runsOf(sizesOf(["2500 kVA, 750 kVA", name], name, t2), t2, () => capacity([name]));
  const h750 = hintsOf(t2, "", r2.find((r) => r.cap.value === 750).sizing), h2500 = hintsOf(t2, "", r2.find((r) => r.cap.value === 2500).sizing);
  assert.equal(h750.volt, undefined);
  assert.deepEqual(h2500.volt?.volts, [6300]);
  // Gói một cỡ: như cũ (chữ cả gói, pha cả gói)
  assert.deepEqual(hintsOf("Chương V. Yêu cầu kỹ thuật\nĐiện áp: 230V, 1 pha").volt?.volts, [230]);
});

// Soát #1717 D3: dòng điện áp của thiết bị khác không là điện áp tổ máy.
test("D3: không đọc điện áp từ MCCB / cầu dao / tủ trung thế / chuyển tần số / tụ bù / điện áp vào, thứ cấp, lưới, điều khiển", () => {
  for (const t of ["Thiết bị đóng cắt bảo vệ (MCCB): điện áp 220Vac hoặc 230Vac", "MCCB 200A: Điện áp định mức: 415V", "ACB có điện áp làm việc định mức 690V AC",
    "Cầu dao đảo chiều 150A: tần số 50Hz, điện áp 660V", "Tủ trung thế 7,2kV: điện áp định mức ≥ 7,2kV", "Máy cắt 6kV: điện áp làm việc ≥6,3kV",
    "Bộ chuyển tần số 50Hz sang 400Hz: Điện áp vào 3 pha 380 V", "Biến tần: điện áp 380V", "Lắp đặt hệ thống tụ bù; cấp điện áp 0,4kV",
    "Điện áp đầu vào: 230-400V ± 15 V", "Điện áp vào: 220V/50Hz", "Input voltage: 400VAC", "Điện áp thứ cấp: 0,4kV", "Điện áp sơ cấp: 22kV",
    "Đo đếm hiển thị điện áp lưới 1 pha, 3 pha (0-600V)", "Điện áp điều khiển: 220VAC", "Control voltage: 230V", "Điện áp cuộn coil: 220VAC",
    "Thí nghiệm tụ điện, điện áp định mức ≤ 1000V", "Thử điện áp xoay chiều tăng cao 2,4kV (4Uo) trong 04 giờ", "Điện áp: 3x160 tới 690 V"])
    for (const ph of [3, 1]) assert.equal(voltNeedOf(t, ph), null, `${ph}p ${t}`);
  // Ca ngược: dòng của tổ máy vẫn đọc — kể cả cột "CB" (cơ bản) của bảng tiêu chí, "điện áp trung thế 6,3 kV", "Điện áp ra"
  assert.deepEqual(voltNeedOf("4 Cấp điện áp 220/380 V - 230/400 V CB Kiểm tra tài liệu của hãng", 3)?.volts, [380, 400]);
  assert.deepEqual(voltNeedOf("Máy phát điện 2500 kVA: Điện áp ra 6.3kV; hệ số công suất ≥0.8", 3)?.volts, [6300]);
  assert.deepEqual(voltNeedOf("Đầu phát: điện áp trung thế 6,3 kV, 3 pha", 3)?.volts, [6300]);
  assert.deepEqual(voltNeedOf("Máy phát điện 100KVA: Điện áp 230/400VAC, 3 pha - 4 dây; tần số 50Hz.", 3)?.volts, [400]);
  // Dòng thiết bị khác từng làm hai mức xung đột (null); nay bỏ nên còn điện áp tổ máy
  assert.deepEqual(voltNeedOf("Máy phát điện 100KVA: Điện áp 230/400VAC, 3 pha\nCầu dao đảo chiều 150A: điện áp 660V", 3)?.volts, [400]);
  // Gói chỉ có điện áp từ dòng MCCB: không có điện áp cần
  assert.equal(hintsOf("Chương V. Yêu cầu kỹ thuật\nThiết bị đóng cắt bảo vệ (MCCB): điện áp 1 pha 220/230Vac, 3 pha 380/400Vac\nMáy phát 3 pha 50 kVA").volt, undefined);
});

// Soát #1717 lần 2 D3 (IB2500363751, gói "trạm biến áp, máy phát điện và thang máy"): cấp điện áp của TRẠM / MÁY BIẾN ÁP "22/0,4 kV"
// không là điện áp tổ máy (dòng nguyên văn của bidhist + dạng gặp ở hsmttext); "0,4 kV" một mình của tổ máy giữ.
test("D3 lần 2: '22/0,4kV' của trạm / máy biến áp không là điện áp tổ máy", () => {
  for (const t of ["- Cấp điện áp 22/0,4kV;", "- Điện áp: 22/0,4kV ± 6% ÷10%", "Cấp điện áp: 22/0.4kV.", "Điện áp:                                      22/0.4kV",
    "MBA 630 KVA-35-22/0,4KV kiểu                       Điện áp: 35-22/0,4 kV", "Điện áp phía cao thế / 22/0.4 kV", "Điện áp 35kV/0,4kV",
    "Trạm biến áp 400kVA: điện áp 400V", "MBA 1000kVA điện áp 400V"])
    for (const ph of [3, 1]) assert.equal(voltNeedOf(t, ph), null, `${ph}p ${t}`);
  // gói IB2500363751: dòng 22/0,4 kV là dòng DUY NHẤT nêu điện áp → không còn điện áp cần
  assert.equal(hintsOf("Chương V. Yêu cầu kỹ thuật\nMáy phát điện 500kVA\n- Cấp điện áp 22/0,4kV;\n- Điện áp sơ cấp: 22kV\n- Điện áp thứ cấp: 0,4kV").volt, undefined);
  // Ca ngược: điện áp danh định "0,4 kV" của chính tổ máy vẫn đọc
  assert.deepEqual(voltNeedOf("Máy phát điện: Điện áp danh định 0,4 kV, 3 pha", 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf("Điện áp định mức: 0,4kV", 3)?.volts, [400]);
});

test("cáp Uo/U '0,6/1 kV', dải 'a kV–b kV' trung thế: không là điện áp cần, vẫn tính xung đột (tau-va-dien-ap-cap PR B)", () => {
  // Dòng nguyên văn của 4 chữ hsmttext gói máy phát (IB2300238745_0, IB2500143055_0, IB2400095756_0, IB2400129388_0) + các dạng khác.
  for (const t of ["▪ Điện áp định mức: 0,6/1kV", "Cấp điện áp: 0.6/1kV", "Điện áp làm việc 3kV-40.5kV", "- Điện áp hoạt động: 0.6/1 kV",
    "Điện áp: 0.6/1KV", "Điện áp danh định 0,6/1 (1,2) kV", "Điện áp định mức Uo/Uđm(Um) 12/20(24)kV", "- Điện áp định mức: 12,7/22(24)kV.",
    "Điện áp danh định ≥ 6/10(12)kV", "Cấp điện áp 0.6/1kV hoặc 0.45/0.75kV.", "Vệ sinh bảo dưỡng máy biến điện áp 6,3-10,5kV",
    "Quy định tiêu chuẩn cơ sở vật tư thiết bị sử dụng cho lưới điện ngầm cấp điện áp từ 0,4 kV đến 22kV", "Điện áp: 3 – 60kV.", "điện áp 6kV÷21kV"])
    for (const ph of [3, 1, null]) assert.equal(voltNeedOf(t, ph), null, `${ph}p ${t}`);
  // Vẫn là một mức "khác" khi kiểm xung đột: chữ có cả dòng cáp lẫn dòng 400 V (và các dòng thiết bị không ghi tên) giữ không chấm như trước.
  assert.equal(voltNeedOf("Điện áp: 230/400 V\nĐiện áp danh định: 0.6/1kV", 3), null);
  assert.equal(voltNeedOf("Điện áp: 230/400 V\nĐiện áp làm việc 3kV-40.5kV", 3), null);
  // Cùng mức với dòng của tổ máy thì không cản, và không góp số.
  assert.deepEqual(voltNeedOf("Máy phát: Điện áp 400V\nĐiện áp: từ 0,4 kV đến 22kV", 3)?.volts, [400]);
  // Ca ngược: "kVA" không là kV; hai mức gần nhau của máy phát trung thế.
  assert.deepEqual(voltNeedOf("Hạng mục 1 - Máy phát điện chạy dầu 15-20 kVA: Điện áp, pha, tần số: 400/230VAC, 3 pha, 50 Hz", 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf("Máy 12/20 kVA: Điện áp 400/230V", 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf("Điện áp định mức: 6,3-6,6 kV", 3)?.volts, [6600]); // voltsIn chỉ lấy số có đơn vị, như trước
  // Gói: dòng cáp là dòng DUY NHẤT nêu điện áp → không điện áp cần (như #1717 trước khi bỏ dòng 22/0,4 kV làm lộ ra 1.000 V)
  assert.equal(hintsOf("Chương V. Yêu cầu kỹ thuật\nMáy phát điện 250 kVA\nCáp CXV 4x95\n▪ Điện áp định mức: 0,6/1kV").volt, undefined);
});

// dien-ap-ngu-canh (Khoa duyệt 15/12/2026, cau-hoi/tau-va-dien-ap-cap.md C2; quét mọi chữ HSMT ở nghiem-thu/dien-ap-ngu-canh.md nhánh
// dieu-phoi). Chữ dựng lại theo dạng của các gói thật (không chép chữ HSMT).
test("khối ngữ cảnh: dòng dưới đề mục thiết bị khác bị bỏ, điện áp tổ máy chấm được", () => {
  const gen = "Máy phát điện 200 KVA ngoài trời\n- Số pha: 3 pha\n- Điện áp/ Tần số: 400V/ 50Hz";
  // Cáp dưới đề mục cáp / dòng đặc trưng cáp (IB2300089150_0, IB2200070865_0): hết xung đột 1.000 V.
  assert.deepEqual(voltNeedOf(`${gen}\nCáp điện hạ thế\n1 Quy cách 3x16mm2 + 1x10mm2\n2 Điện áp danh định 0,6/1kV`, 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf(`${gen}\nKết cấu: Vặn xoắn từ sợi đồng\nMặt cắt danh định: Từ 1,5 mm2 đến 1000 mm2\nĐiện áp danh định: Từ 0,6/1kV đến 18/30 kV`, 3)?.volts, [400]);
  // Tụ bù / ATS / cầu dao dưới đề mục của chúng (IB2200070865_0 "3P-440V", IB2600173566_0 "400V-690V", IB2400389666_0).
  assert.deepEqual(voltNeedOf(`${gen}\nTủ tự bù 500 kVAR\nĐiện áp định mức: 3P-440V\nCáp điện hạ thế\nCấp điện áp U0/U: 0,6/1 kV.`, 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf(`${gen}\nB Thông số tủ chuyển nguồn ATS\n1 Điện áp ≥ 480V\nCáp CXV\n5 Tiết diện lõi 3x240+1x150mm2\n6 Điện áp danh định 0,6/1kV`, 3)?.volts, [400]);
  assert.deepEqual(voltNeedOf(`${gen}\nII Cầu dao đảo 400A\n- Số cực: 4\n- Điện áp hoạt động định mức: 400V-690V`, 3)?.volts, [400]);
  // Đề mục tổ máy / đầu phát dạng bảng (IB2500061368_0 kiểu "II. | Thông số kỹ thuật đầu phát điện").
  assert.deepEqual(voltNeedOf("II. | Thông số kỹ thuật đầu phát điện\n1 Điện áp danh định (dây/pha) 380V/220V hoặc 400V/230V\nVI Tủ chuyển đổi nguồn tự động\n2 | Điện áp 480V\nCáp đồng CXV 3x240+1x150mm2\n- Cấp điện áp: 0,6/1kV", 3)?.volts, [380, 400]);
  // Nhãn của chính dòng (bidhist "Tủ ATS 750kVA: …", "MPĐ 750kVA: …").
  assert.deepEqual(voltNeedOf("MPĐ 750kVA: Điện áp, tần số, số pha: 230V/400V/3P/50Hz\nTủ ATS 750kVA: Thiết bị chuyển mạch - điện áp làm việc: Điện áp làm việc lớn nhất 690VAC\nTủ ATS 750kVA: Cáp: Điện áp danh định 0,6/1kV", 3)?.volts, [400]);
  // Dòng "1 |250kVA có vỏ chống ồn, điện áp 230/400V": của tổ máy dù đề mục phía trên là "Máy cắt …".
  assert.deepEqual(voltNeedOf("Máy cắt bảo vệ đầu cực\nĐiện áp 480VAC\n1 |250kVA có vỏ chống ồn, điện áp 230/400V\nCáp CXV 4x95mm2\nCấp điện áp 0,6/1kV", 3)?.volts, [400]);
  // Ue / Uimp của thiết bị đóng cắt, "hiển thị / đo đếm" của đồng hồ: như dòng ở khối thiết bị khác.
  assert.deepEqual(voltNeedOf(`${gen}\n+ Điện áp hoạt động Ue: ≥ 690V;\n- Đo đếm, hiển thị điện áp máy phát 1 pha, 3 pha (0-600V).`, 3)?.volts, [400]);
});

test("khối ngữ cảnh: không rõ khối / khối tổ máy yếu → giữ không chấm, không gỡ xung đột", () => {
  // Không đề mục: như #1765 (cáp vẫn tính xung đột).
  assert.equal(voltNeedOf("Điện áp: 230/400 V\nĐiện áp danh định: 0.6/1kV", 3), null);
  // Dòng chỉ NHẮC máy phát (bảng ATS "Kèm theo máy phát điện 100kVA", IB2600341462_4): không là căn cứ để gỡ xung đột với cáp.
  assert.equal(voltNeedOf("1 Chủng loại ATS 3 pha\n≥ 200A (Kèm theo máy phát điện 100kVA)\n5 Điện áp AC 400VAC hoặc rộng hơn\nCáp CXV 1 lõi\ntính tiết diện 16mm2\n- Điện áp danh nghĩa: Tối thiểu 0,6/1kV", 3), null);
  assert.equal(voltNeedOf("Thử nghiệm vận hành máy phát điện dưới điều kiện tải thay đổi.\n1 Điện áp làm việc: 220/380V ~ 240/415V AC\nCáp Cu/PVC 2 lớp\nđiện áp: 0.6/1 kV.", 3), null);
  // Không dòng tổ máy: bỏ dòng thiết bị khác không được để lộ dòng không rõ khối (IB2300088957_0: danh mục tiêu chuẩn "1000V; IEC…").
  assert.equal(voltNeedOf("1000V; IEC 60265 Tủ cao thế với điện áp trên 1kV\nTrạm biến áp 22/0,4kV\n- Cấp điện áp: 0.4kV.", 3), null);
  // Không dòng tổ máy nhưng chữ đang có mức: chỉ được bớt mức của thiết bị khác (IB2200040782_0).
  assert.deepEqual(voltNeedOf("- Điện áp: 3 pha 220/380V\nVC-CXV - Màu sắc: Đen.\n14 200A - Điện áp định mức: 415V.", 3)?.volts, [380]);
  // Mọi dòng điện áp ở khối thiết bị khác: không chấm (IB2300146729_0 MBA, IB2300218430_0 ATS, IB2500055933_0 cáp 480 V).
  assert.equal(voltNeedOf("I Máy biến áp công suất 560kVA\n6. Điện áp cuộn hạ thế 0.4 kV", 3), null);
  assert.equal(voltNeedOf("Tủ chuyển nguồn tự động ATS công suất ≥ 400A\n- Điện áp: 230/400VAC", 3), null);
  assert.equal(voltNeedOf("PT đo lường tổ máy GT11\n+ Voltage: 24,0/50,0/3,0/125kV, 50Hz", 3), null);
});

test("khối ngữ cảnh: đề mục không bắt nhầm", () => {
  // "96 x 100 mm" (hành trình pít-tông) không là tiết diện cáp (chỉ "mm2 / mm²").
  assert.deepEqual(voltNeedOf("Máy phát điện 1 pha\n- Đường kính x hành trình pít-tông: 96 x 100 mm\n- Điện áp: 1 pha. 230V/50Hz", 1)?.volts, [230]);
  // Dòng phụ kiện "Cáp nguồn đầu ra: Có, kèm dây cáp 2x6mm²" trong bảng tổ máy không mở khối cáp.
  assert.deepEqual(voltNeedOf("Máy phát điện 5 kVA\nCáp nguồn đầu ra: Có, kèm dây cáp nguồn bằng đồng 2x6mm²\nĐiện áp định mức: 220V/230V\nCáp điện 2x6mm2\nĐiện áp danh định 0,6/1kV", 1)?.volts, [220, 230]);
  // Bồn dầu là phụ kiện tổ máy: không là đề mục thiết bị khác.
  assert.deepEqual(voltNeedOf("Máy phát 560kVA\n- Bồn chứa dầu nhiên liệu đế máy\n* Điện áp: 230/400V (220/380V), 3P/4W, 50Hz", 3)?.volts, [380, 400]);
  // "Thông số kỹ thuật của máy phát điện …" là đề mục tổ máy (từ "của" sau "kỹ thuật" không làm tên máy thành tân ngữ).
  assert.deepEqual(voltNeedOf("2.1.1.1 Máy biến áp:\n- Điện áp hạ thế: 0,4kV\nCác thông số kỹ thuật của máy phát điện dạng container:\nĐiện áp: 220-380V\nCáp CXV 4x95mm2\nCấp điện áp 0,6/1kV", 3)?.volts, [380]);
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
