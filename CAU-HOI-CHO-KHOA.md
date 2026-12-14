# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (13)
- cau-cu-1312 · C5 | không chặn | westinpower-tan-so.md câu 1–2: hai điện áp cùng đầu phát chung một chỗ, hay giữ dòng 127/220 V dù HSMT dùng 380/220 V | xem báo cáo
- cau-cu-1312 · C6 | không chặn | soat-1663-1665.md câu 3: đổi tiêu đề 17 bảng thay thế | xem báo cáo
- cau-cu-1312 · C7 | không chặn | soat-1641.md (a): winco n1003 Vanguard 3564 xăng; Honda GC160 để trống nhiên liệu | xem báo cáo
- cau-cu-1312 · C8 | không chặn | soat-1609-lan-2.md / winco-sua.md: bỏ ô nén n1021 / n1027 / n1028 | xem báo cáo
- cau-cu-1312 · C9 | không chặn | hoan-tat-3-pr.md (c)(d): fg-wilson tên đôi "P1250-1M / P1250-1"; wintpower n103 8 tờ lệch bảng cũ | xem báo cáo
- cau-cu-1312 · C10 | không chặn | powerco.md: PCS13P ↔ PCS12P; 1103A-33TG2 "4 In line" | xem báo cáo
- cau-cu-1312 · C11 | không chặn | pdf-cgm-italia.md câu 3–4: 2500CU "QKS60G23"; 900B / 1000B khác web | xem báo cáo
- cau-cu-1312 · C12 | không chặn | pdf-dot-4b.md câu 2–4, pdf-dot-2.md câu 1–4, pdf-edge.md câu 1–5, pdf-dot-4.md câu 1, 3 | xem báo cáo
- cau-cu-1312 · C13 | không chặn | chua-ro-ba-ca.md: 609805 nhận hãng đầu phát từ mã (UC274F = Stamford); 595853 BĐK ghi ở gaps | xem báo cáo
- cau-cu-1312 · C14 | không chặn | hsmt-cau-4-9.md, soat-1569-1580.md, xuat-xu-theo-ve.md: IB2500287209, IB2300062472, IB2300249535 | xem báo cáo
- cau-cu-1312 · C15 | không chặn | longkai-doc-lai.md câu 2–4, no-nho-bo-doc.md câu 1–5 | xem báo cáo
- cau-cu-1312 · C16 | không chặn | to-may-tai-san.md câu 2–3: "DSE7320 / EMCP4.4"; RUIFEN6120 / FG100 | xem báo cáo
- cau-cu-1312 · C17 | không chặn | web-dot-5-tiep.md, cao-lai-15-ncc-2.md (2), keypower-voltgent.md (2) | xem báo cáo

## Đã hỏi, chờ Khoa đáp (8)
- goi-y-626251 · C1 | không chặn | Mục "Gần đạt nhất" khi không cấu hình nào chắc đạt | có
- goi-y-626251 · C2 | không chặn | Trong nhóm "chưa rõ", máy có mã gốc không đạt xuống sau kèm cảnh báo | có
- keypower-233 · C1 | chặn: không chặn | 27 tờ keypower bị cổng OCR loại oan vì đọc sai ô MODEL (vd. "KP-ME50P" cho KP-M650P; thử 5 tờ có ảnh: 5 / 5 model + động cơ đúng trang). Bộ nạp hiện bỏ mọi tờ cổng loại và soát mắt chỉ lấp ô cổng để trống, nên muốn nạp phải sửa mã (cho ô model soát mắt thay quyết định loại của cổng rồi chạy lại cổng cho các ô khác). Có làm không? | Đề xuất: có, nhưng làm SAU đợt soát 207 tờ cổng nhận (không cần sửa mã); bù ước ≤ 166 ô genset + 23 ô động cơ bắt buộc.
- keypower-233 · C2 | chặn: không chặn | Mã nạp cấu hình riêng `<model>@<động cơ>` cho tờ in động cơ khác trang (luật Khoa 13/12) chưa có. 4 tờ đã soát đủ điều kiện (p395 p410 p489 p496); p280 p568 p269 p729 có ô chứa 0 mà ≠ trang nên luật 0/O không cho nhận. Làm mã cho 4 tờ này và giữ không nạp 4 tờ vướng 0/O? | Đề xuất: có; 4 tờ vướng 0/O giữ không nạp (p280 trang ghi "120V 4000 G63" có vẻ sai, nêu riêng nếu muốn sửa trang).
- keypower-233 · C3 | chặn: không chặn | p799 (KPX-S750P): tờ in "6KTAA25-G321", trang "6KTAA25-G32.1" (chỉ khác dấu chấm; hai người đọc trùng). Coi là cùng động cơ để nạp, hay cấu hình riêng, hay không nạp? | Đề xuất: không nạp tự động; nếu Khoa coi dấu chấm không có nghĩa thì nạp như cùng động cơ (bù 4 ô genset).
- keypower-233 · C4 | chặn: không chặn | 5 tờ nhóm (a) (p387 p483 p486 p765 p1001) có ô cần đọc chứa I hoa / l thường, chưa có luật nhận (kiểu chữ tờ dễ lẫn I / l / 1). Áp luật như 0/O (hai người đọc trùng VÀ khớp mã trang từng ký tự, chỉ keypower)? | Đề xuất: có, cùng điều kiện như luật 0/O.
- keypower-233 · C5 | chặn: không chặn | 23 tờ keypower ghi MODEL KHÁC trang chứa nó (10 tờ "…P" trên trang "…S", 13 tờ khác số, công suất tờ = trang; p178 là máy khác hẳn). Nạp theo model tờ sẽ tạo model trang web không có. Bỏ qua, hay nạp vào model trang? | Đề xuất: bỏ qua (không biết bên nào ghi sai); không nạp vào model trang vì tờ không in model đó.
- soat-1666-1667 · C2 | chặn: không chặn | 22 ô nén / dung tích / xi lanh MÂU THUẪN MỌI NGUỒN KHÁC còn trong dữ liệu (20 tác giả đã liệt kê "giữ" vì không đổi top 30, 2 chưa liệt kê: huipu n108 dung tích 1288 L, jlmech n139 dung tích 392; ví dụ tecgen n479 WP10D238E200 dung tích 6,75 ↔ 9,7 của 6 NCC; n558 QSZ13-G10 25,8 ↔ 13). Khoa chỉ duyệt "giữ số chỉ một NCC ghi", chưa duyệt giữ số mâu thuẫn mọi nguồn: bỏ nốt 22 ô bằng ngoại lệ tường minh? | Bỏ nốt (cùng căn cứ với 14 ô đã bỏ; mỗi ô một mục `WEB_DOT6_DROPSPEC` kèm nguồn khác ghi), giữ ô một nguồn như đã duyệt.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
