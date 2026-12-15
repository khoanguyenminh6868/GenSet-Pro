# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (8)
- lop-g-dong-co · C1 | không chặn | Volvo Penta 13 tờ động cơ (sources/volvo-penta n1001–1009, 1013, 1015–1017) ghi "Engine speed governing in accordance with ISO 8528-5 G3." nhưng PDF hai cột cắt câu thành hai dòng xen chữ cột bên kia, nên không có dòng nguyên văn liền để lưu ở bảng tờ (verify.mjs đòi nguyên văn). Có đọc lớp G3 cho 13 tờ này không? | Đề xuất: có, việc riêng: volvo-penta.mjs tự ghép hai mẩu ("Engine speed governing in" + "accordance with ISO 8528-5 G3.") và lưu hai dòng nguyên văn, bộ đọc nhận cặp dòng; chưa làm ở #1778.
- lop-g-dong-co · C2 | không chặn | HD Hyundai 4 tờ (n1005, 1010, 1011, 1012) ghi "G3 Class(ISO 8528-5)" ở mục tính năng, không nói là của bộ điều tốc. Có tính là lớp ổn tần của động cơ không? | Đề xuất: không (câu không nêu điều tốc; brief "chỉ đọc khi câu nêu rõ").
- lop-g-dong-co · C3 | không chặn | Perkins 404J-E22TAG (n106) ghi "achieving key power nodes with ISO 8528-5 Class G3 load acceptance" (năng lực nhận tải, câu tiếp thị). Có đọc thành lớp G3 không? | Đề xuất: không.
- soat-1773-1770-1771 · C1 | không chặn | Khi HSMT có dải ổn tần, #1770 thêm câu "ổn tần: HSMT ±x%, cần xác nhận (chưa chấm điểm); nguồn không ghi" vào lý do xếp của (ít nhất) ~39.600 dòng ứng viên ở 201 lượt đo. Chữ đúng ý Khoa 15/12 nhưng lặp ở gần như mọi dòng; có thu gọn (vd. một câu chung cho cả lượt) không? | Đề xuất: giữ như PR (đã duyệt C2 / C3); chỉ thu gọn nếu màn hình thấy rối.
- soat-1773-1770-1771 · C2 | không chặn | Main tiến 3 PR sau số đo top 30 (#1777 đụng config-bot bước chọn bộ điều khiển, #1763, #1769); cả ba PR gộp sạch. Có cần đo lại top 30 ngay trước khi merge #1770 / #1771 không? | Đề xuất: không (không đụng ổn áp / chọn máy); đo lại nếu điều phối muốn chắc.
- soat-1774 · C1 | chặn: #1774 | PR #1774 chấm "không nguồn nào ghi số xi lanh / tỉ số nén / điều tốc → không đạt" nhưng 18 / 37 check mới có nguồn trong repo mà catalog chưa đọc (bỏ oan 4 cấu hình: FAWDE 4DX21-45D-YFD10W, DHY110KSE, Googol GPDG3300E / GPDG3000E; chưa rõ 1: GP88 6BTA5.9G5). Sửa thế nào trước khi merge? | (a) thêm vào `noInfoOf` bước quét chữ `sources/` (tệp nhắc đúng mã động cơ có dòng nhãn nén / điều tốc / xi lanh = có thông tin, giữ chưa rõ / cần xác nhận), bắt được cả 7 ca bỏ sót; (b) việc riêng đọc 7 tờ chưa đọc; chưa merge khi chưa có (a) hoặc (b) cho 4 ca chắc.
- soat-1774 · C2 | không chặn | Tờ một tổ máy của NCC khác ghi "Engine Model | <mã động cơ>" + "Compression Ratio | …" (tecgen-fujian n396 / n309 / n269 / n453 / n681) có tính là nguồn của động cơ trong luật không-thông-tin không? | Có (cùng mã, nguyên văn); hiện `modelFacts` / `stdOther` không lấy nên luật coi là không có.
- soat-1774 · C3 | không chặn | IB2600601829 (6BTA5.9G5): HSMT tỉ số nén 17,5:1, nguồn aksa-power n2004 ghi 17.6:1 (lệch 0,1). Theo luật nén hiện có (làm tròn) có coi là cùng không? | Theo luật làm tròn một chữ số lẻ đang dùng; Khoa chốt rồi chạy lại gói.

## Đã hỏi, chờ Khoa đáp (5)
- dung-tich-in3 · C1 | không chặn | Tờ Cummins QSB7-G5 (cummins-engines n1006) ghi "6.69 litre (275 in.3)": 275 in³ = 4,51 L, không khớp 6,69 L, nên bộ đọc mới KHÔNG đọc ô này (hai số không cùng thể tích, giữ "ambiguous" như trước). Đường kính × hành trình của chính tờ (107 × 124 mm, 6 xi lanh) ra 6,69 L. Có cho ngoại lệ tường minh đọc 6,69 L cho đúng tờ này không? | Đề xuất: cho ngoại lệ tường minh (NCC + n + dòng nguyên văn), làm cùng lúc với PR #1738 vì ô này chỉ tới bộ đọc qua makerSourceUses của #1738.
- soat-1723-lan-2 · C2 | không chặn | Bộ lọc "tờ 3 pha + máy chủ hãng" chỉ áp cho tên nối bằng mã hãng. Các khoá trơn có từ trước (S1L2-K1 tờ 1 pha n1076, LSA47.2L9 / M8 tờ depco n1021, S4L1D-D4 / D41 bản chép gfe n1030, S0L2-P1 tờ 1 pha n1077) vẫn nhận tờ đó. Có áp cả cho các khoá này không? | Không làm trong #1723; nếu muốn thì việc riêng, danh sách đã nêu.
- soat-1737 · C1 | chặn: không chặn #1737 | Tờ FG Wilson P26-3SU (n1015, hệ số công suất 1, đầu phát FGL20050, cùng khối kVA 24 / 26 với P26-3S) KHÔNG có trong bảng brochure "24 – 220 KVA RANGE" nên PR để trống số pha; hậu quả: sau PR nó vẫn lọt top 30 của hai gói 20 kVA ba pha (IB2300139360#0, IB2300165519#0, hạng 24, điểm 177) trong khi P26-3S / P26-6S bị loại. Anh có muốn tìm căn cứ riêng cho P26-3SU (ví dụ trang sản phẩm hoặc brochure có dòng "3SU") rồi thêm vào ngoại lệ, hay giữ trống? | đề xuất: giữ trống theo luật "không suy ra"; chỉ thêm khi có nguồn nêu rõ P26-3SU là một pha.
- soat-1742-1752-1753 · C1 | không chặn | Ô lọc Khởi động của tab Động cơ xếp TR2 (Lister Petter, tờ ghi "Starting | Hand (electric)") vào "Điện, không ghi điện áp" vì chữ có "electr"; tờ không nói rõ là khởi động bằng tay hay bằng điện. Có giữ như vậy (cùng bộ đọc với đường NCC) hay xếp những ô có chữ "Hand" vào "Đề tay / giật nổ"? | Đề xuất: giữ nguyên ở #1753; nếu muốn đổi thì PR riêng sửa `startOf` cho cả hai đường (chỉ TR2 đổi trong dữ liệu hiện có).
- soat-1760 · C2 | không chặn | Sau #1760, 17 / 54 gói đổi có InteliLite 4 AMF25 và InteliLite 4 MRS16 hoà hẳn (cùng số đạt, bậc 2, cùng mô-đun); bộ chọn lấy dòng đứng trước theo thứ tự danh sách model nên MRS16 (chỉ khởi động) có thể thắng AMF25 khi HSMT không đòi AMF. Có cần luật phá hoà (vd. ưu tiên loại AMF) không? | Giữ như hiện tại cho #1760; hỏi riêng khi sửa `lowestCtlRows` (cùng PR bỏ InteliDrive, C4 của comap-khe-cam).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (20)
- nghiem-thu/dien-ap-ngu-canh.md
- nghiem-thu/gop-1696-1750.md
- nghiem-thu/lop-g-dong-co.md
- nghiem-thu/luat-dong-co-1512.md
- nghiem-thu/on-ap-on-tan-sua.md
- nghiem-thu/perkins-us-gal-vo-dong.md
- nghiem-thu/quet-trang-tau.md
- nghiem-thu/soat-1696-1750.md
- nghiem-thu/soat-1764-1765.md
- nghiem-thu/soat-1774.md
- nghiem-thu/soat-1777.md
- nghiem-thu/soat-sua-nho-1512-3.md
- nghiem-thu/sua-nho-3-tiep.md
- trang-thai/dong-co-loc-gon.md
- trang-thai/on-ap-on-tan-sua.md
- trang-thai/perkins-us-gal-vo-dong.md
- trang-thai/soat-1777.md
- trang-thai/soat-sua-nho-1512-3.md
- trang-thai/sua-nho-3-tiep.md
- trang-thai/web-dot-6-sau-1701.md
