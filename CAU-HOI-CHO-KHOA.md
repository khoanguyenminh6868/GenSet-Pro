# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (21)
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
- dieu-toc-doc-dung · C1 | chặn: #1698 | Luật "NCC ghi cả hai kiểu → cần xác nhận, 0 điểm" viết thành luật chung (một NCC tự ghi hai kiểu cho cùng mã) bắt 52 động cơ chứ không chỉ 27 của nhóm G5: thêm 29 model của G1 / G2 / G6 / G7 (chỉ 4BT3.9-G2 đổi điểm +40 → 0, có ở 7 gói top 30), thiếu 4 model G5 (WP13D385E200, WP41D100E200, WP41D80E200, WP6D167E200) vì căn cứ chỉ là chữ trang jet-power[135]. Giữ luật chung hay chỉ áp danh sách 27 model G5? | Giữ luật chung (máy đọc được, không phải danh sách tay; 48 / 52 model chỉ đổi lý do, điểm vẫn 0; khi duyệt G1 / G2 thì luật tờ hãng đặt TRƯỚC luật này nên không bị chặn).
- dieu-toc-doc-dung · C2 | không chặn | Luật common rail hiện chỉ đọc fact `fuelsys` của đúng mã nên ra 7 model, không phải 10 như điều tra: TWD1673GE ("UNIT INJECTOR HYBRID") và 12V175PZL1/0 (chữ EUP chỉ trên trang, không thành fact) vẫn "chưa rõ". Có mở việc đọc hệ nhiên liệu trên trang thành fact cho các mã này không? | Không mở bây giờ; giữ chặt theo fact (đúng luật "không suy ra"), ghi vào hàng đợi đọc thông số nếu sau này đọc lại trang Volvo / Weichai 12V175.
- ghep-dau-phat-2 · C1 | không chặn | Dòng chỉ ghi công suất dự phòng (standby, không có prime), ví dụ IB2600603983 HDSC700 "770 kVA (dự phòng)": code đòi đầu phát ≥ 770 kVA (số lớn nhất dòng ghi, chặt nhất), không chia 1,1 như luật dải công suất. Giữ cách chặt này hay đổi sang standby / 1,1? | Giữ (không đoán mức prime; đầu phát dư chút chấp nhận được).
- lees-a4 · C1 | không chặn | 5 tờ lees LSDS / LSM: bảng tờ cũ chữ Hán ghi kích từ "无刷自励" (tự kích), tờ mới cùng tổ máy in "Brushless, Permanent-Magnet," (PMG); a4 giữ số tờ mới — được không? | giữ số tờ mới (nguyên văn nguồn mới nhất, không ghép hai nguồn)
- lees-a4 · C2 | không chặn | Thêm trường tiêu hao 25 % tải (`fuel25`) vào spec-fields? 244 tờ leesLS in ô này, a4 chưa đọc vì chưa có trường | chưa cần (Gợi ý cấu hình không dùng); nếu cần thì duyệt trường mới, PR riêng
- lees-a4 · C3 | không chặn | 14 tờ lees còn thiếu công suất (ô kW lệch kiểu "| Standby | 160" không có chữ kW cùng dòng, vd. LSC200S3-E): đọc theo thứ tự trang như LSV715S3-E? | không đọc (số không kèm đơn vị trên dòng, dễ nhầm); chờ OCR / tờ khác
- soat-1666-1667 · C1 | chặn: #1666 và #1667 | Hai PR đợt 6 có bản ghi sai mã động cơ / lệch cột (222 bản ghi weichai-heavy-machinery n301 / n312 / n316 đọc mã tổ máy làm mã động cơ; 13 bản ghi mã động cơ là chữ rác như "68dB(A)", "1-2 Years"; 37 bản ghi động cơ mang mã đầu phát TGI…; 25 bản ghi công suất trộn hai sản phẩm). Cho tác giả BỎ các trang / bản ghi đó (cách đã dùng với n271 / n283) rồi soát lại, hay chờ sửa bộ đọc? | Bỏ các trang / bản ghi (nhanh, không đụng bộ đọc), liệt kê vào báo cáo; sửa bộ đọc là việc riêng. Sau đó đo lại top 30.
- soat-1666-1667 · C2 | chặn: không chặn | 22 ô nén / dung tích / xi lanh MÂU THUẪN MỌI NGUỒN KHÁC còn trong dữ liệu (20 tác giả đã liệt kê "giữ" vì không đổi top 30, 2 chưa liệt kê: huipu n108 dung tích 1288 L, jlmech n139 dung tích 392; ví dụ tecgen n479 WP10D238E200 dung tích 6,75 ↔ 9,7 của 6 NCC; n558 QSZ13-G10 25,8 ↔ 13). Khoa chỉ duyệt "giữ số chỉ một NCC ghi", chưa duyệt giữ số mâu thuẫn mọi nguồn: bỏ nốt 22 ô bằng ngoại lệ tường minh? | Bỏ nốt (cùng căn cứ với 14 ô đã bỏ; mỗi ô một mục `WEB_DOT6_DROPSPEC` kèm nguồn khác ghi), giữ ô một nguồn như đã duyệt.

## Đã hỏi, chờ Khoa đáp (2)
- goi-y-626251 · C1 | không chặn | Mục "Gần đạt nhất" khi không cấu hình nào chắc đạt | có
- goi-y-626251 · C2 | không chặn | Trong nhóm "chưa rõ", máy có mã gốc không đạt xuống sau kèm cảnh báo | có

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (8)
- nghiem-thu/dieu-toc-doc-dung.md
- nghiem-thu/ghep-dau-phat-2.md
- nghiem-thu/lees-a4.md
- nghiem-thu/soat-1666-1667.md
- trang-thai/dieu-toc-doc-dung.md
- trang-thai/ghep-dau-phat.md
- trang-thai/soat-1666-1667.md
- trang-thai/soat-1685.md
