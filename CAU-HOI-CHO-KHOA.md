# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (1)
- lop-g-dong-co · C4 | không chặn | Sau khi gộp #1696 (87 tờ perkins.com), 4 tờ mới n1014 / 1015 / 1087 / 1088 (2506C-E15TAG1 / TAG3 / TAG2 / TAG4) cũng ghi "Governing to ISO 8528-5 class G3 with isochronous capability", nhưng bảng của chúng ("… — Perkins") do perkins-sheets.mjs sinh và perkins-sheets.test đòi mọi dòng nằm trong mục "Theo từng mã" của nguồn, còn câu nằm ngoài mục đó (CI đỏ khi thêm). #1778 KHÔNG thêm. Có đọc lớp G3 cho 3 model chưa có (2506C-E15TAG1 / TAG3 / TAG4; TAG2 đã có G3 từ n1040) không? | Đề xuất: có, việc riêng nhỏ: perkins-sheets.mjs đưa câu lớp G vào bảng của mã khi tờ chỉ của một mã (tờ nhiều mã thì soát câu có áp cho mọi mã không) và nới perkins-sheets.test cho đúng dòng này; đo lại bản chuẩn.

## Đã hỏi, chờ Khoa đáp (5)
- dung-tich-in3 · C1 | không chặn | Tờ Cummins QSB7-G5 (cummins-engines n1006) ghi "6.69 litre (275 in.3)": 275 in³ = 4,51 L, không khớp 6,69 L, nên bộ đọc mới KHÔNG đọc ô này (hai số không cùng thể tích, giữ "ambiguous" như trước). Đường kính × hành trình của chính tờ (107 × 124 mm, 6 xi lanh) ra 6,69 L. Có cho ngoại lệ tường minh đọc 6,69 L cho đúng tờ này không? | Đề xuất: cho ngoại lệ tường minh (NCC + n + dòng nguyên văn), làm cùng lúc với PR #1738 vì ô này chỉ tới bộ đọc qua makerSourceUses của #1738.
- soat-1723-lan-2 · C2 | không chặn | Bộ lọc "tờ 3 pha + máy chủ hãng" chỉ áp cho tên nối bằng mã hãng. Các khoá trơn có từ trước (S1L2-K1 tờ 1 pha n1076, LSA47.2L9 / M8 tờ depco n1021, S4L1D-D4 / D41 bản chép gfe n1030, S0L2-P1 tờ 1 pha n1077) vẫn nhận tờ đó. Có áp cả cho các khoá này không? | Không làm trong #1723; nếu muốn thì việc riêng, danh sách đã nêu.
- soat-1737 · C1 | chặn: không chặn #1737 | Tờ FG Wilson P26-3SU (n1015, hệ số công suất 1, đầu phát FGL20050, cùng khối kVA 24 / 26 với P26-3S) KHÔNG có trong bảng brochure "24 – 220 KVA RANGE" nên PR để trống số pha; hậu quả: sau PR nó vẫn lọt top 30 của hai gói 20 kVA ba pha (IB2300139360#0, IB2300165519#0, hạng 24, điểm 177) trong khi P26-3S / P26-6S bị loại. Anh có muốn tìm căn cứ riêng cho P26-3SU (ví dụ trang sản phẩm hoặc brochure có dòng "3SU") rồi thêm vào ngoại lệ, hay giữ trống? | đề xuất: giữ trống theo luật "không suy ra"; chỉ thêm khi có nguồn nêu rõ P26-3SU là một pha.
- soat-1742-1752-1753 · C1 | không chặn | Ô lọc Khởi động của tab Động cơ xếp TR2 (Lister Petter, tờ ghi "Starting | Hand (electric)") vào "Điện, không ghi điện áp" vì chữ có "electr"; tờ không nói rõ là khởi động bằng tay hay bằng điện. Có giữ như vậy (cùng bộ đọc với đường NCC) hay xếp những ô có chữ "Hand" vào "Đề tay / giật nổ"? | Đề xuất: giữ nguyên ở #1753; nếu muốn đổi thì PR riêng sửa `startOf` cho cả hai đường (chỉ TR2 đổi trong dữ liệu hiện có).
- soat-1760 · C2 | không chặn | Sau #1760, 17 / 54 gói đổi có InteliLite 4 AMF25 và InteliLite 4 MRS16 hoà hẳn (cùng số đạt, bậc 2, cùng mô-đun); bộ chọn lấy dòng đứng trước theo thứ tự danh sách model nên MRS16 (chỉ khởi động) có thể thắng AMF25 khi HSMT không đòi AMF. Có cần luật phá hoà (vd. ưu tiên loại AMF) không? | Giữ như hiện tại cho #1760; hỏi riêng khi sửa `lowestCtlRows` (cùng PR bỏ InteliDrive, C4 của comap-khe-cam).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (25)
- nghiem-thu/dien-ap-ngu-canh.md
- nghiem-thu/gop-1696-1750.md
- nghiem-thu/luat-dong-co-1512.md
- nghiem-thu/may-tau-phan-loai.md
- nghiem-thu/on-ap-on-tan-sua.md
- nghiem-thu/perkins-us-gal-vo-dong.md
- nghiem-thu/quet-trang-tau.md
- nghiem-thu/soat-1696-1750.md
- nghiem-thu/soat-1764-1765.md
- nghiem-thu/soat-1772-1775-1776.md
- nghiem-thu/soat-1774.md
- nghiem-thu/soat-1777.md
- nghiem-thu/soat-1779-1780.md
- nghiem-thu/soat-sua-nho-1512-3.md
- nghiem-thu/sua-nho-3-tiep.md
- trang-thai/dong-co-loc-gon.md
- trang-thai/may-tau-phan-loai.md
- trang-thai/on-ap-on-tan-sua.md
- trang-thai/perkins-us-gal-vo-dong.md
- trang-thai/soat-1772-1775-1776.md
- trang-thai/soat-1774.md
- trang-thai/soat-1777.md
- trang-thai/soat-sua-nho-1512-3.md
- trang-thai/sua-nho-3-tiep.md
- trang-thai/web-dot-6-sau-1701.md
