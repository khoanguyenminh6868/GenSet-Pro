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

## Đã hỏi, chờ Khoa đáp (2)
- comap-pr2 · C1 | chặn: #1695 | Manual ComAp ghi RS232, SNMP, Modbus TCP, BMS (InteliLite 4, InteliGen4 200, InteliGen 500 / 500 G2) chỉ có qua mô-đun cắm của hãng (CM-RS232-485, CM3-Ethernet). Luật Q2 (20/11/2026) chỉ cho RS232 / RS485 / USB / BMS / Modbus / SNMP / CAN lấy từ chính bộ điều khiển, nên nay các bộ này "chưa rõ" ở những chức năng đó và "bộ thấp nhất đủ" ComAp đổi sang bộ chưa có manual (InteliSys Gas, InteliNano AMF5) ở 33 / 264 gói. Có cho mô-đun cắm cùng hãng mà manual nêu làm đạt các cổng này (kèm ghi chú như Ethernet) không? | Đề xuất: cho đạt qua mô-đun khi manual của chính bộ nêu tên mô-đun, ghi "RS232 nằm trên mô-đun CM-RS232-485, không trên bộ điều khiển" như Ethernet; bộ không có manual giữ luật cũ.
- man-dong-co-chinh-hang · C3 | không chặn | Ô lọc tab Động cơ (xi lanh, tỉ số nén) lọc theo "giá trị chính" = số nhiều NCC nhất, còn chi tiết nay in đậm số của hãng. Hai chỗ có thể khác nhau (hãng 6, nhiều NCC ghi 4). Đổi ô lọc theo số hãng khi có không? | Đề xuất: không đổi trong PR này; nếu muốn thì PR riêng: số hãng (nếu có) là giá trị chính của ô lọc, đo lại `loc-dong-co-so.mjs`.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
