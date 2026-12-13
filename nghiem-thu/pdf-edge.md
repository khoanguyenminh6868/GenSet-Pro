# pdf-edge: đọc 96 tờ PDF thông số (fg-wilson, elcos, aurora, marathon)

Khoa duyệt 13/12/2026. Hai PR **nháp**, chưa merge: #1604 (fg-wilson) và #1605 (elcos + aurora + marathon). Hai nhánh độc lập, gộp thử với nhau không xung đột.

## Tóm tắt

| NCC | Tờ | Tải được | Đã nạp | Kết quả |
|---|--:|--:|--:|---|
| fg-wilson | 82 | 82 | 78 | 170 bản ghi, 5.100 thông số; 68 tổ máy đã có trên web được thêm số, 10 khoá tổ máy mới |
| elcos | 10 | 8 | 4 | 389 bản ghi (50 và 60 Hz riêng), 232 tổ máy mới |
| aurora | 3 | 3 | 3 | 5 bản ghi, 3 tổ máy mới |
| marathon | 1 | 1 | 1 | 202 đầu phát 60 Hz (kW) |

- Tải bằng curl, cách nhau 6 giây. Không gặp 401, 403, 429 hay CAPTCHA, không cần mở Edge. Elcos PRO và ZIP trả 404.
- Không bản ghi cũ nào đổi (spec-diff của CI: 0 đổi ở cả hai PR; số "mất" là 8 và 14 bản ghi chỉ đổi số thứ tự bảng).
- PDF và ảnh render chỉ ở `genbid-work\pdf-edge\`, không vào git.
@@TOP30@@

## Câu cần Khoa

1. **P26-3S**: web không có bản ghi vì ô động cơ trên trang hãng sai; tờ ghi Perkins 1103A-33G1. Nạp theo tờ?
2. **P40-4S**: tờ ghi 1103C-33TG3, web ghi "1103C-33TG2/3". Coi là một?
3. **P500-3**: tờ in "P500-3_SA", 450 / 500 kVA, web 455 / 500. Có phải cùng máy?
4. **P400-3**: tờ tiếng Tây Ban Nha. Có làm bộ đọc riêng cho một tờ này?
5. **Tên đôi**: web ghi "P2000-3M / P2000-3", tờ in "P2000-3M" nên thành tổ máy riêng (10 model). Gộp?
6. **Tiêu hao 60 Hz**: 7 tờ có cả 50 và 60 Hz; trường tiêu hao của bản chuẩn không ghi tần số nên số 60 Hz chưa nạp. Thêm điều kiện Hz?
7. **Bộ điều khiển "FG100"** (54 tờ) và **DynaGen TG350** (aurora) chưa có trong danh mục bộ điều khiển. Thêm?
8. **Elcos BF** (nạp từ 13/11): 178 dòng cùng bố cục nhưng bộ đọc chung chỉ ra 1 bản ghi và ghi sai mức. Đọc lại bằng bộ đọc mới?

## Cách đọc và kiểm

- fg-wilson: so số với toạ độ chữ trong PDF bằng công cụ tách biệt với bộ đọc: 951 số khớp, 0 lệch, 7 thiếu có chủ ý (nước làm mát 60 Hz). Bốn tờ P26-3SU, PE2500-1, PE2500-2 và bản 10,5 kV không có trong phép so này.
- Soát mắt fg-wilson 17 tờ: P9.5-4, P14-6S, P26-3SU, P33-3, P55-3, P88-6, P110-3, P220-3, P249-5, P300-4, P450-3, P550-2, P813-1, P2500-1P, P1000-1M, PE2500-2 HV, P2250-3M. Các số nhìn thấy đều khớp; tám ảnh cắt mất chiều cao và khối lượng nên hai số đó chưa nhìn.
- Soát mắt elcos 5 trang (SS 10–40 và 275–400 kVA, GMV, TLC, ECHO), marathon 2 trang (PMG 480 V, 1200 rpm): khớp.
- Cột LTP / PRP của elcos là hình, không có trong chữ; đã nhìn trên trang render. LTP ghi là dự phòng, PRP ghi là prime.

## Không đọc, có lý do

- fg-wilson: ngắn mạch, điện kháng, độ méo (không ghi tải), "Battery Charger Amps" (không rõ của bộ nào), cột 60 Hz của tờ chỉ định mức 50 Hz, tiêu hao dự phòng của PE2500-2 10,5 kV (tờ gõ hỏng). P7.5-1S và P12-1S trống hãng đầu phát.
- Công suất tờ khác web: P1100-1M 1010 / 1110 (web 1000 / 1100), P375-4 prime 343,8 (web 338). Giữ cả hai nguồn.
- elcos: RB, SAPS, TF, AGRIPLUS2 không có tổ máy kèm động cơ. Ba dòng iECHO (mã động cơ là logo), GE ECHO 110 H BM AE (ghi GX 390 nhưng 628 cc), bảng 48 VDC của TLC. "Stage 0" không ghi thành tiêu chuẩn khí thải.
- aurora: dung tích AGi6Y ghi "0.99 (cc)", đầu phát AGi25H-T ghi hai model khác nhau ở hai trang, tiêu hao không ghi "mỗi giờ".
- marathon: rated = liên tục NEMA H 125 °C, standby = NEMA H 150 °C. Mỗi model đọc một điện áp. Năm model Class F ghi "N/A" ở cột H không có bản ghi.

Từng tờ: `pdf-edge.tsv` (URL, SHA-256, kết quả, lý do). Mã tạm của bước kiểm: `genbid-work\pdf-edge\cong-cu\`.
