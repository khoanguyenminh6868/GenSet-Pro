# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (0)
- (không có)

## Đã hỏi, chờ Khoa đáp (9)
- dung-tich-in3 · C1 | không chặn | Tờ Cummins QSB7-G5 (cummins-engines n1006) ghi "6.69 litre (275 in.3)": 275 in³ = 4,51 L, không khớp 6,69 L, nên bộ đọc mới KHÔNG đọc ô này (hai số không cùng thể tích, giữ "ambiguous" như trước). Đường kính × hành trình của chính tờ (107 × 124 mm, 6 xi lanh) ra 6,69 L. Có cho ngoại lệ tường minh đọc 6,69 L cho đúng tờ này không? | Đề xuất: cho ngoại lệ tường minh (NCC + n + dòng nguyên văn), làm cùng lúc với PR #1738 vì ô này chỉ tới bộ đọc qua makerSourceUses của #1738.
- soat-1723-lan-2 · C2 | không chặn | Bộ lọc "tờ 3 pha + máy chủ hãng" chỉ áp cho tên nối bằng mã hãng. Các khoá trơn có từ trước (S1L2-K1 tờ 1 pha n1076, LSA47.2L9 / M8 tờ depco n1021, S4L1D-D4 / D41 bản chép gfe n1030, S0L2-P1 tờ 1 pha n1077) vẫn nhận tờ đó. Có áp cả cho các khoá này không? | Không làm trong #1723; nếu muốn thì việc riêng, danh sách đã nêu.
- soat-1737 · C1 | chặn: không chặn #1737 | Tờ FG Wilson P26-3SU (n1015, hệ số công suất 1, đầu phát FGL20050, cùng khối kVA 24 / 26 với P26-3S) KHÔNG có trong bảng brochure "24 – 220 KVA RANGE" nên PR để trống số pha; hậu quả: sau PR nó vẫn lọt top 30 của hai gói 20 kVA ba pha (IB2300139360#0, IB2300165519#0, hạng 24, điểm 177) trong khi P26-3S / P26-6S bị loại. Anh có muốn tìm căn cứ riêng cho P26-3SU (ví dụ trang sản phẩm hoặc brochure có dòng "3SU") rồi thêm vào ngoại lệ, hay giữ trống? | đề xuất: giữ trống theo luật "không suy ra"; chỉ thêm khi có nguồn nêu rõ P26-3SU là một pha.
- soat-1742-1752-1753 · C1 | không chặn | Ô lọc Khởi động của tab Động cơ xếp TR2 (Lister Petter, tờ ghi "Starting | Hand (electric)") vào "Điện, không ghi điện áp" vì chữ có "electr"; tờ không nói rõ là khởi động bằng tay hay bằng điện. Có giữ như vậy (cùng bộ đọc với đường NCC) hay xếp những ô có chữ "Hand" vào "Đề tay / giật nổ"? | Đề xuất: giữ nguyên ở #1753; nếu muốn đổi thì PR riêng sửa `startOf` cho cả hai đường (chỉ TR2 đổi trong dữ liệu hiện có).
- sua-nho-1512-3 · C1 | không chặn (#1717) | Sau khi bỏ dòng "22/0,4 kV" của máy biến áp, 4 chữ hsmttext gói máy phát (IB2300238745, IB2500143055: dòng cáp "Điện áp định mức 0,6/1kV"; IB2400095756, IB2400129388: "Điện áp làm việc 3kV-40.5kV" của bộ cảnh báo đầu cáp) từ "không chấm điện áp" thành chấm theo 1000 V / 3000 V (bidhist không đổi; chỉ đường bot đọc hsmttext). Chặn cả "0,6/1 kV" làm đổi 42 chữ khác (lộ số thiết bị khác 600 / 750 / 690 V). Làm việc riêng? | Đề xuất: việc riêng "điện áp cáp Uo/U 0,6/1 kV + dải kV–kV của thiết bị trung thế", quét mọi chữ trước khi nối.
- sua-nho-1512-3 · C2 | không chặn | mecca-power n190 ("CCS-IMO-Marine-Cummins-Diesel-Engine-Generator") và walter-yangzhou n116 (MARINE, CCFJ…) là trang tổ máy TÀU (mã NT855-D(M), KTA19-DM, 4BTA3.9-GM47…), như huayuan n103 / n104 đã bỏ ở #1730. Bỏ cả trang như #1730? | Đề xuất: bỏ như #1730 ở PR riêng, đo top 30.
- sua-nho-1512-3 · C3 | không chặn | green-power-generators n1257 (tờ GP11) đọc model động cơ "403J-11G (M)" ("(M)" = điều tốc Mechanical theo chính tờ "Regolatore di giri | Governor type … Mechanical"), thành khoá riêng khác "403J-11G". Bỏ "(M)" khỏi model bằng ngoại lệ tường minh như `ENGINE_CELL_TABLES`? | Đề xuất: ngoại lệ tường minh một tờ.
- tach-dieu-kien · C1 | không chặn | Màn Thông số động cơ (PR #1759): ô công suất có từ hai bộ điều kiện nay in mỗi bộ một dòng, các phần nối " · " ("dự phòng (standby) · 1500 rpm · 50 Hz · công suất net"); ô chỉ MỘT bộ vẫn giữ trong ngoặc nối ", " như cũ ("213 kWm (số của hãng Volvo Penta; điều kiện: dự phòng (standby), 1800 rpm, 60 Hz, công suất net)"), đứng cạnh nhau trông không đồng bộ. Đổi cả ô một bộ sang " · " không? | Đề xuất: giữ như brief (chỉ ô nhiều bộ); Khoa muốn đồng bộ thì đổi ở PR sau (một dòng mã).
- tach-dieu-kien · C2 | không chặn | Ví dụ trong brief rút "công suất net" thành "net"; PR #1759 giữ nguyên chữ "công suất net" / "công suất gross" (theo "giữ nguyên chữ từng tờ"). Có rút thành "net" / "gross" không? | Đề xuất: giữ "công suất net" (rõ nghĩa hơn cho người không quen chữ net / gross).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (4)
- nghiem-thu/tach-dieu-kien.md
- trang-thai/dung-tich-in3.md
- trang-thai/tach-dieu-kien.md
- trang-thai/web-dot-6-bo-cuc.md
