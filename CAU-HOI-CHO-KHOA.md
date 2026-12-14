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

## Đã hỏi, chờ Khoa đáp (5)
- dieu-toc-doc-dung · C1 | chặn: #1698 | Luật "NCC ghi cả hai kiểu → cần xác nhận, 0 điểm" viết thành luật chung (một NCC tự ghi hai kiểu cho cùng mã) bắt 52 động cơ chứ không chỉ 27 của nhóm G5: thêm 29 model của G1 / G2 / G6 / G7 (chỉ 4BT3.9-G2 đổi điểm +40 → 0, có ở 7 gói top 30), thiếu 4 model G5 (WP13D385E200, WP41D100E200, WP41D80E200, WP6D167E200) vì căn cứ chỉ là chữ trang jet-power[135]. Giữ luật chung hay chỉ áp danh sách 27 model G5? | Giữ luật chung (máy đọc được, không phải danh sách tay; 48 / 52 model chỉ đổi lý do, điểm vẫn 0; khi duyệt G1 / G2 thì luật tờ hãng đặt TRƯỚC luật này nên không bị chặn).
- ghep-dau-phat-2 · C1 | không chặn | Dòng chỉ ghi công suất dự phòng (standby, không có prime), ví dụ IB2600603983 HDSC700 "770 kVA (dự phòng)": code đòi đầu phát ≥ 770 kVA (số lớn nhất dòng ghi, chặt nhất), không chia 1,1 như luật dải công suất. Giữ cách chặt này hay đổi sang standby / 1,1? | Giữ (không đoán mức prime; đầu phát dư chút chấp nhận được).
- goi-y-626251 · C1 | không chặn | Mục "Gần đạt nhất" khi không cấu hình nào chắc đạt | có
- goi-y-626251 · C2 | không chặn | Trong nhóm "chưa rõ", máy có mã gốc không đạt xuống sau kèm cảnh báo | có
- soat-1666-1667 · C2 | chặn: không chặn | 22 ô nén / dung tích / xi lanh MÂU THUẪN MỌI NGUỒN KHÁC còn trong dữ liệu (20 tác giả đã liệt kê "giữ" vì không đổi top 30, 2 chưa liệt kê: huipu n108 dung tích 1288 L, jlmech n139 dung tích 392; ví dụ tecgen n479 WP10D238E200 dung tích 6,75 ↔ 9,7 của 6 NCC; n558 QSZ13-G10 25,8 ↔ 13). Khoa chỉ duyệt "giữ số chỉ một NCC ghi", chưa duyệt giữ số mâu thuẫn mọi nguồn: bỏ nốt 22 ô bằng ngoại lệ tường minh? | Bỏ nốt (cùng căn cứ với 14 ô đã bỏ; mỗi ô một mục `WEB_DOT6_DROPSPEC` kèm nguồn khác ghi), giữ ô một nguồn như đã duyệt.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
