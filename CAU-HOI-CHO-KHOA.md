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
- man-dong-co-chinh-hang · C1 | không chặn | Đơn vị công suất động cơ: bản chuẩn in "kWm" cho mọi số, đường cũ in nguyên chữ ô ("1380KW", "1097" không đơn vị, "1380/1849 kW/Hp"). Đếm cả hai đường (mục đang hiện): bản chuẩn A nguồn ghi rõ kWm / flywheel / mechanical 590 mục (232 động cơ), B nguồn ghi "kW" 5.545 (1.872), C không ghi đơn vị 76 (62), HP 250 (134); khi cả màn về đường cũ: A 640 (242), B 4.486 (1.716), C 977 (494), HP 49 (45). Trong B, 268 mục / 217 động cơ bằng đúng kW điện của chính dòng tổ máy (nghi là kW điện). Ghi thống nhất thế nào? | Đề xuất một mẫu cho cả hai đường: "<số> kWm" khi nguồn ghi rõ kWm / kW cơ; "<số> kW (nguồn ghi kW, cột công suất động cơ)" khi nguồn chỉ ghi kW; "<số> (nguồn không ghi đơn vị)" khi không ghi; HP giữ "HP" như nguồn; sau số luôn kèm mức (liên tục / dự phòng) và tốc độ 1500 / 1800 rpm khi nguồn ghi; mục B bằng kW điện của dòng tổ máy thêm "bằng kW điện của tổ máy cùng dòng". Cần thêm cờ "nguồn ghi đơn vị gì" vào bản chuẩn (PR riêng, đo lại). Chưa đổi gì.
- man-dong-co-chinh-hang · C2 | không chặn | "Chính hãng" theo định nghĩa sẵn có (isPartMaker, Khoa 30/11/2026) tính cả động cơ CHƯA RÕ HÃNG mà NCC vai engine_maker ghi (vd. cameo-power máy nhỏ CP190F). Giữ như vậy cho màn này không? | Đề xuất: giữ (định nghĩa đã duyệt); muốn chặt hơn thì chỉ tính khi hãng model khớp tên NCC.
- man-dong-co-chinh-hang · C3 | không chặn | Ô lọc tab Động cơ (xi lanh, tỉ số nén) lọc theo "giá trị chính" = số nhiều NCC nhất, còn chi tiết nay in đậm số của hãng. Hai chỗ có thể khác nhau (hãng 6, nhiều NCC ghi 4). Đổi ô lọc theo số hãng khi có không? | Đề xuất: không đổi trong PR này; nếu muốn thì PR riêng: số hãng (nếu có) là giá trị chính của ô lọc, đo lại `loc-dong-co-so.mjs`.
- man-dong-co-chinh-hang · C4 | không chặn | 189 dòng (4 động cơ chỉ có loại này) tờ hãng có ghi mục nhưng màn chưa hiện số của tờ (đường kính × hành trình 67, làm mát 41, nạp khí 28, dầu 25, kiểu động cơ 19…; số tờ "Datasheet:" của NCC hãng chỉ vào bản chuẩn, chưa có nhóm trên màn). Màn ghi "Tờ của hãng có ghi mục này nhưng màn chưa hiện được số của tờ". Có chuyển các trường này sang bản chuẩn để hiện số hãng không? | Đề xuất: có, theo thứ tự nhiều dòng nhất (đường kính × hành trình, làm mát, nạp khí, dầu), mỗi nhóm một PR có đo cũ ↔ mới.
- man-dong-co-chinh-hang · C5 | không chặn | Mục "Thông số động cơ" ở chi tiết tab Tổ máy (`TM.partHtml` của to-may.js) KHÔNG dùng chung hàm với Danh mục nên chưa tách số hãng / số NCC (brief: chỉ đổi khi dùng chung). Có làm cùng cách ở đó không? | Đề xuất: có, PR riêng (doc bộ phận ở đó đã có `ids`? cần thêm `maker` vào doc bộ phận + kho đồng bộ máy).
- man-dong-co-chinh-hang · C6 | không chặn | Nhóm đường cũ (giá trị catalog, không mang số nguồn) không áp được ngoại lệ MAKER_EXCLUDE theo từng nguồn: NCC hãng có nguồn khác của cùng model thì mọi giá trị nó ghi đều tính là hãng. Đo 14/12/2026: 0 động cơ rơi vào ca này (nguồn loại trừ shengdong n101, cameo n108 / n110 không có NCC đó trong `makers` của model); chấp nhận luật này cho các ca sau không? | Đề xuất: chấp nhận, ghi bẫy ở web/CLAUDE.md (đã ghi).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
