# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (8)
- keypower-207 · C1 | chặn: không chặn | 22 tờ keypower in tên model KHÁC trang chứa nó mà công suất + động cơ (ảnh) + Hz = trang (10 tờ "…P" trên trang "…S", 12 tờ khác số; báo cáo `nghiem-thu/keypower-23-khac-model.md`): có nạp vào model của TRANG như ngoại lệ tường minh từng tờ (ghi tên in trên tờ trong tệp nguồn) không? Cần mã nhỏ mới. | Đề xuất: có (bù 34–48 ô mỗi tờ, phần lớn model trang S chỉ có công suất); không tạo model theo tên tờ, không gộp vào model in tên (đều là máy khác).
- keypower-207 · C2 | chặn: không chặn | p178 (tờ "KP-D70P" 48/60 trên trang KP-D73P 58/72.5) và p1113 (tờ "KPX-YC69P" công suất = trang nhưng in động cơ YC4D80Z-D20, trang YC4D100Z-D20): giữ không nạp? | Đề xuất: giữ không nạp.
- keypower-207 · C3 | chặn: không chặn | p395 (trang KP-30P / 4DW92-39D-HMS20W) có tờ in động cơ 4DX21-45D: cấu hình riêng KP-30P@4DX21-45D ĐÃ có trang p860 + tờ n1313; tờ p395 (PDF khác) chỉ thêm 0 ô và ghi bồn 80 L ↔ n1313 90 L. Nạp p395 làm nguồn thứ hai (thêm mâu thuẫn bồn) hay bỏ? PR #1707 đang bỏ. | Đề xuất: bỏ.
- keypower-207 · C4 | chặn: không chặn | p840 / p841: hai người đọc trùng "BF6M1013FC G2" / "BF6M1013FC G3", trang ghi "BF6M1013FCG2" / "BF6M1013FCG3"; có chữ 0 nên luật 0/O đòi khớp trang TỪNG KÝ TỰ, chỉ khác dấu cách → không nạp. Cho luật 0/O bỏ qua dấu cách (như luật chung)? | Đề xuất: có (dấu cách không đổi mã; luật chung đã bỏ dấu cách).
- keypower-207 · C5 | chặn: không chặn | p394: tờ in "44DW92-35D" (hai người trùng), trang "4DW92-35D" (thừa một chữ 4 — có vẻ lỗi in). Ngoại lệ tường minh như p799 hay không nạp? | Đề xuất: không nạp (khác một ký tự số, không chỉ dấu câu).
- keypower-207 · C6 | chặn: không chặn | p401: ô động cơ "CA6DF2D - 14D" (hai người trùng) nhưng bộ đọc catalog không nhận mã có dấu cách quanh gạch → bảng ra 0 bản ghi; tờ bù 0 ô. Bỏ qua? | Đề xuất: bỏ qua (không nới bộ đọc mã).
- keypower-207 · C7 | chặn: không chặn | Ba trang keypower có vẻ ghi sai tên model (p223 "KP-W375P" công suất 320/400; p524 "KPX-C494P" 315/394; p497 KP-H900P mà tờ in KP-H913P). Chỉ ghi nhận? | Đề xuất: chỉ ghi nhận, không sửa dữ liệu trang.
- keypower-207 · C8 | chặn: không chặn | Top 30 #1706 ↔ main: 13 dòng NCC khác bị loại mới (comappower / yanan-power MTU 16V4000G84F và 12V4000G74F, sr-genset 6DTAA8.9-G23; 1 dòng rời top 30 ở IB2300163186#3) do thông số chỉ tờ keypower mới ghi trên cùng khoá động cơ. Chấp nhận như #1647 hay tra lý do từng dòng trước? | Đề xuất: chấp nhận; nếu cần soát thì tra trường gây loại bằng `soat-ly-do-gop.mjs`.

## Đã hỏi, chờ Khoa đáp (0)
- (không có)

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (4)
- nghiem-thu/keypower-207.md
- trang-thai/keypower-207.md
- trang-thai/soat-1686.md
- trang-thai/web-dot-6.md
