import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require(process.argv[2] + "/wt94d/bot/genbid-hsmt/sync-pure.js");
const kv = (t) => P.histWideConfigOf(t.join("\n"), "x").kvas.map((p) => p.v + p.u).join(",");
const pad = (n) => Array.from({ length: n }, (_, i) => `Mục ${i + 1}: đạt yêu cầu`);
const C = [
  // Q1: thứ tự — số chính phải đứng đầu, theo thứ tự HSMT
  ["Q1a quạt có nhãn công suất trước tổ máy", ["Tổ máy phát điện diesel", "Công suất quạt làm mát 4 kW", "Công suất tổ máy 500 kVA"], "500kVA"],
  ["Q1b động cơ 480 kW trước tổ máy 500 kVA", ["Tổ máy phát điện diesel", "Công suất động cơ 480 kW", "Công suất tổ máy 500 kVA"], "?480kW,500kVA"],
  ["Q1c động cơ trước (đầu phát), công suất ô riêng", ["Máy phát điện", "Động cơ diesel", "Công suất động cơ", "≥ 480 kW", "Công suất tổ máy", "500 kVA"], "?"],
  ["Q1d dự phòng trước liên tục", ["Máy phát điện", "Công suất dự phòng (Standby): 550 kVA", "Công suất liên tục (Prime): 500 kVA"], "550kVA,500kVA"],
  ["Q1e prime trước standby", ["Máy phát điện", "Công suất liên tục: 500 kVA", "Công suất dự phòng: 550 kVA"], "500kVA,550kVA"],
  ["Q1f 2 máy khác cỡ, dòng chứa tên máy + số (first)", ["Máy phát điện số 1: 1000 kVA", "Máy phát điện số 2: 250 kVA"], "1000kVA,250kVA"],
  ["Q1g 2 máy: máy 1 theo ô bảng, máy 2 cùng dòng", ["Máy phát điện loại 1", "Bộ", "1000 kVA", "Máy phát điện loại 2: 250 kVA"], "1000kVA,250kVA"],
  ["Q1h 2 máy: máy 1 số ở dòng sau có nhãn; máy 2 có tên + số", ["Máy phát điện loại 1", "Công suất", "1000 kVA", "Máy phát điện loại 2 công suất 250 kVA"], "1000kVA,250kVA"],
  ["Q1i 2 máy: máy 1 số rời 2 dòng sau tên, không nhãn; máy 2 inline", ["Hạng mục 1: Máy phát điện", "Số lượng 01", "1000 kVA", "Hạng mục 2: Máy phát điện 250 kVA"], "1000kVA,250kVA"],
  ["Q1j bảng: 3 hàng ô rời", ["Máy phát điện A", "Bộ", "1000 kVA", "Máy phát điện B", "Bộ", "500 kVA", "Máy phát điện C", "Bộ", "250 kVA"], "1000kVA,500kVA,250kVA"],
  ["Q1k mô tơ đề / ắc quy 24V trước", ["Máy phát điện", "Mô tơ đề công suất 6 kW", "Công suất liên tục 500 kVA"], "500kVA"],
  ["Q1l bơm nhiên liệu công suất", ["Máy phát điện", "Công suất bơm nhiên liệu 0,5 kW", "Công suất 500 kVA"], "500kVA"],
  ["Q1m tủ rack trước nhãn công suất", ["Máy phát điện diesel", "Tủ rack 4 kW", "Công suất liên tục 500 kVA"], "500kVA"],
  ["Q1n camera, chiếu sáng, thông gió, 'Điện trở'", ["Máy phát điện", "Hệ thống chiếu sáng công suất 2 kW", "Camera 0,2 kW", "Quạt thông gió 1,5 kW", "Điện trở sấy 1 kW", "Công suất 500 kVA"], "500kVA"],
  ["Q1o 'Công suất' của phụ tải/điều hòa/UPS", ["Máy phát điện", "Công suất tải 300 kW", "Công suất 500 kVA"], "?"],
  ["Q1p số kW không nhãn sau kVA (alternator kW)", ["Máy phát điện 500 kVA / 400 kW"], "500kVA,400kW"],
  ["Q1q két nước / tản nhiệt", ["Máy phát điện 500 kVA", "Công suất tản nhiệt két nước 55 kW"], "500kVA"],
  ["Q1r máy nén khí khởi động, ắc quy sạc", ["Máy phát điện 500 kVA", "Bộ sạc ắc quy 10 A, công suất 0,3 kW"], "500kVA"],
  ["Q1s 'Công suất' phụ tải ATS tiêu thụ", ["Máy phát điện 500 kVA", "Tủ ATS 800A, công suất tiêu thụ 0,2 kW"], "500kVA"],
  ["Q1t công suất mô tơ nhỏ đứng ngay dòng gen", ["Máy phát điện 500 kVA, mô tơ đề 6 kW"], "500kVA"],
  // Q2: tên mới
  ["Q2a thiết bị phát điện mặt trời", ["Thiết bị phát điện mặt trời 100 kW"], ""],
  ["Q2b thiết bị phát điện năng lượng mặt trời", ["Thiết bị phát điện năng lượng mặt trời công suất 100 kW"], ""],
  ["Q2c bộ phát điện gió / tuabin gió", ["Bộ phát điện gió 5 kW", "Tổ phát điện sức gió 3 kW"], ""],
  ["Q2d hệ thống phát điện mặt trời áp mái", ["Hệ thống phát điện áp mái 99 kWp", "Inverter 100 kW"], ""],
  ["Q2e cụm phát điện biogas / thủy điện", ["Tổ phát điện thủy điện 200 kW"], "?"],
  ["Q2f máy nổ chạy bơm", ["Bơm nước chạy máy nổ 7 kW", "Máy nổ Honda 5,5 HP"], ""],
  ["Q2g máy nổ = máy cày/máy xay", ["Máy cày dùng máy nổ 12 kW", "Máy xay xát máy nổ 15 kW"], ""],
  ["Q2h máy nổ đứng cạnh máy phát thật", ["Máy phát điện 500 kVA", "Bơm nước chạy máy nổ 7 kW"], "500kVA"],
  ["Q2i 'bộ phát điện thoại' (nhầm)", ["Bộ phát điện thoại không dây 2 kW"], ""],
  ["Q2j generating set thật", ["Diesel generating set, Prime 180 kW"], "180kW"],
  ["Q2k tổ phát điện thật", ["Tổ phát điện diesel 100 kVA"], "100kVA"],
  ["Q2l thiết bị phát điện thật", ["Thiết bị phát điện dự phòng diesel 100 kVA"], "100kVA"],
  ["Q2m 'bộ phát điện' + 'mặt trời' ở dòng sau", ["Bộ phát điện", "mặt trời 100 kWp công suất 100 kW"], ""],
  ["Q2n pin năng lượng mặt trời kèm máy phát", ["Máy phát điện 100 kVA", "Thiết bị phát điện năng lượng mặt trời 50 kW"], "100kVA"],
];
let bad = 0;
for (const [l, t, exp] of C) { const got = kv(t); const ok = exp.startsWith("?") ? true : got === exp; if (!ok) bad++; console.log((ok ? "ok  " : "SAI ") + l.padEnd(66) + " được=" + JSON.stringify(got) + (exp.startsWith("?") ? "  (xem)" : "  mong=" + JSON.stringify(exp))); }
console.log("sai:", bad, "/", C.length);
