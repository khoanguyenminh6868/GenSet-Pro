# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (8)
- koten-ocr-2 · C1 | không chặn (#1719) | koten n4005 KB60D5: sau khi sửa mã đọc sai "KB60DS" → KB60D5 (mục 2), dòng cũ trùng máy với dòng mới của CHÍNH tệp 50HZ Baudouin (cùng URL) nên PR thêm 2 ô xi lanh 4 / điều tốc Electronic như mọi dòng cùng URL của #1686 (bàn giao chỉ nêu KP180D5). Giữ hay bỏ hai ô này? | Đề xuất giữ (cùng luật #1686, ≥ 2 lượt + bằng giá trị nhiều NCC khác nhất).
- koten-ocr-2 · C2 | không chặn (#1719) | Mục 3 (dòng tờ làm tròn kW): 3 dòng đã có bản ghi koten cùng tổ máy + động cơ nhưng khác một số công suất — KY75D5 Y4110ZLD (tờ 66/80, n5001 66/83), KS15D5 4Z2.3-G11 (tờ 13/17, n143 13.2/17.5), KS110D6 4HTAA4.3-G21 (tờ 97/120, n5001 96/120). PR KHÔNG nạp (theo chỉ dẫn "không trùng tổ máy + động cơ đã có"). Có cần ghi thêm bản ghi thứ hai theo tờ catalogue không? | Đề xuất không (giữ một bản ghi mỗi máy; lệch là do tờ làm tròn).
- koten-ocr-2 · C3 | không chặn | Mục 3: KB18D5, KB29D6, KB38D6 có công suất qua 2 lượt (đã soát ảnh) nhưng mã động cơ chỉ 1 lượt đọc đúng (4M06G20/5, 4M06G25/6, 4M06G33/6) nên chưa nạp. Có cho nạp bằng ngoại lệ tường minh nữa (nhìn ảnh xác nhận mã động cơ) không? | Đề xuất để việc sau, cần nhìn ảnh từng dòng trước.
- perkins-87 · C1 | không chặn | Tờ 5006A, 5006AC, 5008A, 5008AC của perkins.com có dấu chìm "Provisional" (số tạm của hãng). Có dùng số các tờ này không? | Vẫn dùng: là tờ hãng đang đăng, chưa có bản khác
- soat-1706-1707 · C1 | chặn: không chặn | `ocr-sheet-load.mjs` (#1706) nới kiểm luật 0/O từ `^0/O` thành `0/O` nên chuỗi luật I/l (có chữ "0/O") cũng mở được cổng 0/O; dữ liệu hiện tại không bị. Sửa lại `^0\/O` trước hay sau khi merge? | Đề xuất: sửa ngay trong #1706 (một dòng), không đổi dữ liệu.
- soat-1706-1707 · C2 | chặn: không chặn | KP-V200P (p127): tờ in standby 180/225, trang và hai dòng khác (n482, n495) ghi 176/220. Giữ số tờ theo luật 12/12 hay bỏ ô standby của tờ này? | Đề xuất: giữ (luật đã có), ghi nhận.
- web-dot-6-supermaly-61 · C5 | không chặn | supermaly n181 / n182 (tổ máy chính SP70GFS / SP42GFS, trang ghi "Fuel Grade：(standard)0#light diesel oil"): mở bộ đọc hai cặp nhãn thì cho bản ghi đầu phát UC224E / BC184H nhiên liệu diesel, trong khi acepow-fuan n251 đọc cùng hai mã là khí (tên trang) → test bất biến fuel-p1-p2 (một khoá một nhiên liệu) đỏ. Nên: (a) để n181 / n182 chưa mở (đang làm, như #1667), (b) mở và cho bất biến miễn khoá ĐẦU PHÁT (đầu phát dùng chung tổ máy diesel và khí), hay (c) mở và bỏ riêng nhiên liệu của hai bản ghi đầu phát? | (b): bất biến chỉ có nghĩa với động cơ; đầu phát không có nhiên liệu riêng — PR riêng, đo top 30.
- web-dot-6-supermaly-61 · C6 | không chặn | supermaly khối tổ máy liên quan không có dòng "Power：…" của tổ máy (vd. n109 / n117 "Genset Model：SN700GFS" rồi "Model: DP180LB / Power: 636.25KVA"; n128 / n176 / n185 / n188 "SP880GFS … Power: 881.25KVA") thì bộ đọc lấy công suất ĐỘNG CƠ làm công suất tổ máy (rated 636.25 / 881.25 kVA; tổ máy chính cùng tên ghi 625 kVA). Có từ trước PR này (#1667). Sửa không? | Có, việc riêng: ở supermaly, "Power:" đứng sau "Model:" động cơ là của động cơ, không làm công suất tổ máy (danh sách tường minh NCC), liệt kê mọi bản ghi đổi.

## Đã hỏi, chờ Khoa đáp (3)
- man-dong-co-3 · C1 | không chặn | "Ô lọc công suất" của Danh mục lọc theo công suất TỔ MÁY ghi ở các dòng nguồn (kVA / kW), không có số của hãng động cơ; PR giữ nguyên ô này. Có cần thêm ô lọc công suất ĐỘNG CƠ (kWm / HP, theo số hãng khi có) không? | Đề xuất: chưa làm; nếu cần thì PR riêng (ô mới, đo lại).
- man-dong-co-3 · C2 | không chặn | Khí thải ghi trên tờ hãng mà NCC không ghi (5 dòng "tờ hãng có ghi") nay hiện trên chi tiết nhưng ô lọc Khí thải chưa theo chúng (bản chuẩn lưu {thang, mức}, ô lọc đọc chữ). Làm cho đủ? | Đề xuất: làm ở PR sau, quy đổi {thang, mức} sang mã ô lọc bằng bảng tường minh, đo lại.
- man-dong-co-3 · C3 | không chặn | Bộ đọc ô Làm mát xếp "Jacket Water and Charge Air Cooled" (tờ Hyundai P126TI) vào cả "nước" lẫn "gió" vì chữ "Charge Air Cooled" (làm mát khí nạp). Bỏ cụm "charge air cooled" trước khi đọc như đã bỏ "intercooled"? | Đề xuất: có, sửa ở PR riêng kèm đo `loc-dong-co-so.mjs`.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (5)
- nghiem-thu/dieu-toc-52.md
- nghiem-thu/perkins-87.md
- trang-thai/dieu-toc-52.md
- trang-thai/soat-1706-1707.md
- trang-thai/web-dot-6-bo-cuc.md
