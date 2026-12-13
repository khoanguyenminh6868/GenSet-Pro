import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require(process.argv[2] + "/wt94d/bot/genbid-hsmt/sync-pure.js");
const kv = (t) => P.histWideConfigOf(t.join("\n"), "x").kvas.map((p) => p.v + p.u).join(",");
const pad = (n) => Array.from({ length: n }, (_, i) => `Mục ${i + 1}: đạt yêu cầu`);
const C = [
  // Gói có CẢ máy phát và điện mặt trời / gió / thủy điện
  ["S1 máy phát rồi điện mặt trời (dòng riêng)", ["Máy phát điện diesel 500 kVA", "Hệ thống điện mặt trời áp mái 100 kWp"], "500kVA"],
  ["S2 điện mặt trời rồi máy phát (dòng riêng)", ["Hệ thống điện mặt trời áp mái 100 kWp", "Máy phát điện diesel 500 kVA"], "500kVA"],
  ["S3 cùng dòng: máy phát trước, mặt trời sau", ["Máy phát điện 500 kVA, hệ thống điện mặt trời 100 kWp"], "500kVA"],
  ["S4 cùng dòng: mặt trời trước, máy phát sau", ["Hệ thống điện mặt trời 100 kWp và máy phát điện 500 kVA"], "500kVA"],
  ["S5 máy phát DỰ PHÒNG cho điện mặt trời, số SAU chữ mặt trời", ["Máy phát điện dự phòng cho hệ thống điện mặt trời, công suất 500 kVA"], "500kVA"],
  ["S6 máy phát + 'năng lượng mặt trời' cùng dòng trước số", ["Tổ máy phát điện diesel (dự phòng cho điện năng lượng mặt trời) 500 kVA"], "500kVA"],
  ["S7 'Tổ phát điện' + mặt trời trong 25 ký tự", ["Tổ phát điện diesel, hệ thống mặt trời 500 kVA"], "?"],
  ["S8 mặt trời mở đầu hạng mục 1, máy phát hạng mục 2 nhiều dòng", ["Hạng mục 1: Điện mặt trời 100 kWp", "Inverter 100 kW", "Hạng mục 2: Máy phát điện", "Công suất liên tục 500 kVA", "Công suất dự phòng 550 kVA"], "500kVA,550kVA"],
  ["S9 máy phát trước, rồi 'ánh nắng mặt trời' trong vỏ che", ["Máy phát điện 500 kVA", "Vỏ chống ồn, chịu mưa nắng, ánh nắng mặt trời", "Công suất dự phòng 550 kVA"], "500kVA,550kVA"],
  ["S10 'bức xạ mặt trời' trong điều kiện môi trường", ["Máy phát điện", "Bức xạ mặt trời 1000 W/m2", "Công suất liên tục 500 kVA"], "500kVA"],
  ["S11 'nhiệt độ ... mặt trời' (nắng) ", ["Máy phát điện", "Chịu nhiệt độ ngoài trời, phơi dưới mặt trời", "Công suất liên tục 500 kVA"], "500kVA"],
  ["S12 'Điện gió' hạng mục khác sau máy phát", ["Máy phát điện 500 kVA", "Tua bin gió 3 kW"], "500kVA"],
  ["S13 'điện giờ' / 'giờ' không phải gió", ["Máy phát điện 500 kVA", "Vận hành điện giờ cao điểm", "Công suất dự phòng 550 kVA"], "500kVA,550kVA"],
  ["S14 'thủy điện' hạng mục đứng sau", ["Máy phát điện 500 kVA", "Thủy điện nhỏ 200 kW"], "500kVA"],
  ["S15 tổ máy của thủy điện (tổ máy H1)", ["Tổ máy phát điện thủy điện số 1 công suất 30 MW"], "?"],
  // máy nổ phát điện
  ["N1 'máy nổ phát điện' cùng dòng", ["Máy nổ phát điện 45 kVA"], "45kVA"],
  ["N2 'máy nổ' rồi kVA ở dòng sau (xa)", ["Máy nổ", "Công suất 45 kVA"], "?"],
  ["N3 'máy nổ 45kVA'", ["Máy nổ 45 kVA"], "45kVA"],
  ["N4 'máy nổ' + 'phát điện' ở dòng sau", ["Máy nổ", "phát điện, công suất 45 kVA"], "?"],
  ["N5 'máy phát điện (máy nổ) 45 kVA'", ["Máy phát điện (máy nổ) 45 kVA"], "45kVA"],
  ["N6 'máy nổ' chạy bơm", ["Bơm nước chạy máy nổ 7 kW"], ""],
  ["N7 'máy nổ' 100 kVA 60 ký tự sau là phát điện", ["Máy nổ diesel 4 xi lanh, nhãn hiệu Cummins, công suất tổ máy phát điện 100 kVA"], "100kVA"],
  // công suất tối đa / tải thường xuyên của máy phát
  ["L1 'Công suất tối đa' máy phát", ["Máy phát điện", "Công suất tối đa: 550 kVA"], "550kVA"],
  ["L2 'công suất tải thường xuyên của máy phát'", ["Công suất tải thường xuyên của máy phát: 400 kVA"], "400kVA"],
  ["L3 'công suất tải thường xuyên' dòng riêng", ["Máy phát điện", "Công suất tải thường xuyên: 400 kVA"], "?"],
  ["L4 'Tải thường xuyên tối đa của máy phát 400 kVA'", ["Tải thường xuyên của máy phát ≥ 400 kVA"], "400kVA"],
  ["L5 công suất tải liên tục (prime)", ["Máy phát điện", "Công suất tải liên tục: 500 kVA"], "500kVA"],
  ["L6 công suất tải dự phòng", ["Máy phát điện", "Công suất tải dự phòng: 550 kVA"], "550kVA"],
  ["L7 công suất tải định mức", ["Máy phát điện", "Công suất tải định mức: 500 kVA"], "500kVA"],
  ["L8 'Công suất tải' trước kèm 'tại 1500 vòng/phút'", ["Máy phát điện", "Công suất tại 1500 vòng/phút: 500 kVA"], "500kVA"],
  ["L9 phụ tải thật (tải của hệ thống), đứng trước", ["Máy phát điện diesel", "Phụ tải: 300 kW", "Công suất liên tục 500 kVA"], "500kVA"],
  ["L10 'Công suất phụ tải' thật", ["Máy phát điện diesel", "Công suất phụ tải 300 kW", "Công suất liên tục 500 kVA"], "500kVA"],
  ["L11 'công suất tối đa tải của máy phát: 500 kVA'", ["Công suất tối đa tải của máy phát 500 kVA"], "500kVA"],
  ["L12 'máy phát cấp cho tải 300 kW' + 500 kVA", ["Máy phát điện 500 kVA cấp cho tải 300 kW"], "500kVA"],
  ["L13 'công suất tải' ghi trên cùng dòng với máy phát, số sau tải", ["Máy phát điện, công suất tải 400 kVA"], "?"],
  ["L14 'Công suất tải ≥ 400 kVA (prime)'", ["Máy phát điện", "Công suất tải (Prime) ≥ 400 kVA"], "?"],
];
let bad = 0;
for (const [l, t, exp] of C) { const got = kv(t); const ok = exp === "?" ? true : got === exp; if (!ok) bad++; console.log((ok ? "ok  " : "SAI ") + l.padEnd(66) + " được=" + JSON.stringify(got) + (exp === "?" ? "  (xem)" : "  mong=" + JSON.stringify(exp))); }
console.log("sai:", bad, "/", C.length);
