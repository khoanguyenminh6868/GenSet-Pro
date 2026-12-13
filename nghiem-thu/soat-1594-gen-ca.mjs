import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require(process.argv[2] + "/wt94d/bot/genbid-hsmt/sync-pure.js");
const kv = (t) => P.histWideConfigOf(t.join("\n"), "x").kvas.map((p) => p.v + p.u).join(",");
const pad = (n) => Array.from({ length: n }, (_, i) => `Mục ${i + 1}: đạt yêu cầu`);
const C = [
  // [nhãn, dòng, mong đợi (chuỗi kvas) ]
  ["N1 ca gốc của tôi", ["Máy hàn 23 kW", "Máy cắt thép 5 kW", "Máy biến áp 250 kVA", "Công suất máy phát điện 500 kVA"], "500kVA"],
  ["N1b máy phát đứng trước máy hàn", ["Công suất máy phát điện 500 kVA", "Máy hàn 23 kW", "Máy cắt thép 5 kW", "Máy biến áp 250 kVA"], "500kVA"],
  ["N1c máy hàn trước, máy phát sau, 1 dòng", ["Máy hàn 23 kW, máy cắt 5 kW, máy phát điện 500 kVA"], "500kVA"],
  ["N1d máy phát của nhà thầu (thi công)", ["Thiết bị thi công chủ yếu", "Máy phát điện 10 kVA", "Máy hàn 23 kW"], ""],
  // ngược: máy phát thật viết khác kiểu
  ["P1 tổ máy", ["1. Tổ máy phát điện diesel", "Công suất: 250 kVA"], "250kVA"],
  ["P1b chỉ 'Tổ máy'", ["Tổ máy: 250 kVA, diesel"], "250kVA"],
  ["P2 genset", ["Genset 200kVA"], "200kVA"],
  ["P2b generator set prime", ["Generator set", "Prime power: 180 kW"], "180kW"],
  ["P2c Generating set (không 'generator')", ["Diesel generating set", "Prime power: 180 kW"], "180kW"],
  ["P3 máy phát dự phòng", ["Máy phát dự phòng", "Công suất 150 kVA"], "150kVA"],
  ["P4 số ở dòng sau", ["Máy phát điện", "Số lượng: 01", "Xuất xứ: G7", "Công suất liên tục", "100 kVA"], "100kVA"],
  ["P4b số sau 8 dòng", ["Máy phát điện", ...pad(8), "100 kVA"], "100kVA"],
  ["P5 bảng nhiều cột 1 dòng", ["STT | Tên hàng hóa | ĐVT | SL | Công suất", "1 | Máy phát điện diesel | Bộ | 2 | 500 kVA"], "500kVA"],
  ["P5b bảng tách ô", ["1", "Máy phát điện diesel", "Bộ", "02", "500 kVA"], "500kVA"],
  ["P6 nhiều máy", ["Máy phát điện số 1: 500 kVA", "Máy phát điện số 2: 250 kVA"], "500kVA,250kVA"],
  ["P6b hạng mục", ["Hạng mục 1: Máy phát điện 500kVA", "Hạng mục 2: Máy phát điện 1000kVA", "Hạng mục 3: Máy biến áp 1000kVA"], "500kVA,1000kVA"],
  ["P7 xen máy biến áp rồi máy phát", ["Máy phát điện 500 kVA", "Máy biến áp 1000 kVA", "Máy phát điện 250 kVA"], "500kVA,250kVA"],
  ["P8 MVA", ["Máy phát điện: công suất 1,5 MVA"], "1.5MVA"],
  ["P9 tên 'Tổ phát điện'", ["Tổ phát điện diesel", "Công suất 100 kVA"], "100kVA"],
  ["P9b 'Bộ phát điện'", ["Bộ phát điện 100 kVA"], "100kVA"],
  ["P9c 'Thiết bị phát điện'", ["Thiết bị phát điện diesel 100 kVA"], "100kVA"],
  ["P9d 'Nguồn điện dự phòng diesel'", ["Nguồn điện dự phòng diesel 100 kVA"], "100kVA"],
  ["P9e 'Máy phát' trơn", ["Máy phát 100 kVA"], "100kVA"],
  ["P9f 'MPD' không dấu + 'máy nổ'", ["Máy nổ 100 kVA"], "100kVA"],
  ["P10 số TRƯỚC tên (đảo dòng)", ["Công suất: 100 kVA", "Máy phát điện"], "100kVA"],
  ["P11 bảng: tên ở ô trên, công suất sau 14 dòng (có 'Công suất liên tục')", ["Tổ máy phát điện", ...pad(14), "Công suất liên tục", "≥ 100 kVA"], "100kVA"],
  ["P11b tương tự nhưng ghi 'Công suất định mức'", ["Tổ máy phát điện", ...pad(14), "Công suất định mức", "≥ 100 kVA"], "100kVA"],
  ["P11c ghi 'Công suất' + 'Standby' không có 'liên tục'", ["Tổ máy phát điện", ...pad(14), "Công suất Standby ≥ 110 kVA"], "110kVA"],
  ["P11d 14 dòng rồi 'Công suất đầu ra ≥ 100 kVA'", ["Tổ máy phát điện", ...pad(14), "Công suất đầu ra ≥ 100 kVA"], "100kVA"],
  ["P12 'Công suất: 500 kW' kW ở bảng, tên ở tiêu đề chương", ["Chương V. Yêu cầu kỹ thuật máy phát điện", "Công suất: 400 kW"], "400kW"],
  ["P13 tiêu đề 'Yêu cầu kỹ thuật' không nói máy phát; hàng duy nhất", ["Yêu cầu kỹ thuật", "Hàng hóa: Diesel 3 pha 100 kVA", "Công suất ≥ 100 kVA"], ""],
  ["P14 tiếng Anh", ["Diesel Generator 100kVA 3 phase"], "100kVA"],
  ["P15 'MFĐ' / 'MPĐ'", ["MPĐ 100 kVA", "MFĐ 50 kVA"], "100kVA,50kVA"],
  ["P16 kVA có 'KVA' + khoảng trắng '100 K VA'", ["Máy phát điện 100 K VA"], ""],
  ["P17 'Máy phát điện' + 'tủ ATS 800A' + công suất kW", ["Máy phát điện 500kVA", "Tủ ATS 800A", "Công suất 400 kW"], "500kVA,400kW"],
  // rò số lẻ
  ["L1 tủ rack 4 kW sau máy phát", ["Máy phát điện 500 kVA", "Tủ rack 4 kW"], "500kVA"],
  ["L2 quạt / đèn / camera", ["Máy phát điện 500 kVA", "Hệ thống chiếu sáng 2 kW", "Quạt thông gió 1,5 kW", "Camera 0,2 kW"], "500kVA"],
  ["L3 thiết bị văn phòng", ["Máy phát điện 500 kVA", "Tủ điện phân phối 5 kW", "Bơm nhiên liệu 0,75 kW"], "500kVA"],
  ["L4 tủ rack ở dòng gói khác (sau 3 dòng)", ["Máy phát điện 500 kVA", "Số lượng 1", "Xuất xứ G7", "Tủ rack 19 inch, tiêu thụ 4 kW"], "500kVA"],
  ["L5 phụ tải đấu nối", ["Máy phát điện 500 kVA", "Phụ tải: Điều hòa 5 kW, thang máy 11 kW"], "500kVA"],
  ["L6 điều kiện nhà thầu, không có chữ thi công", ["Máy phát điện 500 kVA", "Nhà thầu phải có thiết bị: xe cẩu 5 tấn, Pa lăng 3 kW"], "500kVA"],
  ["L7 UPS 10 kVA kèm", ["Máy phát điện 500 kVA", "UPS 10 kVA"], "500kVA"],
  ["L8 'Tổng công suất tải 300 kW' (tải, không phải máy)", ["Máy phát điện diesel", "Tổng công suất tải dự kiến: 300 kW"], "?"],
];
let bad = 0;
for (const [l, t, exp] of C) { const got = kv(t); const ok = exp === "?" || got === exp; if (!ok) bad++; console.log((ok ? "ok  " : "SAI ") + l.padEnd(72) + "  được=" + JSON.stringify(got) + "  mong=" + JSON.stringify(exp)); }
console.log("sai:", bad, "/", C.length);
