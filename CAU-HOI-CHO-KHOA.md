# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (9)
- luat-dong-co-1512 · C1 | không chặn #1774 | Tốc độ quay: HSMT ghi "1500 v/p" mà KHÔNG nguồn nào của cấu hình ghi tốc độ (dòng tổ máy, tờ hãng động cơ, Hz + số cực đầu phát) — giữ "cần xác nhận" như hiện nay, hay chấm không đạt như xi lanh / tỉ số nén / điều tốc? | Giữ "cần xác nhận": máy 50 Hz bốn cực gần như luôn 1.500 v/p, chấm không đạt sẽ bỏ phần lớn cấu hình không ghi cột tốc độ (trên 25 lượt lưu: đa số check tốc độ đang "nguồn chưa ghi").
- luat-dong-co-1512 · C2 | không chặn #1774 | HSMT ghi "Nêu cụ thể" (kê khai) cho tỉ số nén / xi lanh mà không nguồn nào của động cơ ghi số: PR chấm không đạt (1 ca: DHY110KSE, động cơ HY4A140Z-D25, IB2600601812) thay cho "cần chứng từ" cũ. Giữ không đạt hay giữ "cần chứng từ"? | Giữ không đạt (không có gì để NCC kê khai từ tài liệu hệ thống).
- luat-dong-co-1512 · C3 | không chặn | 65 check xi lanh / tỉ số nén / điều tốc còn "chưa rõ" trên 25 lượt lưu mà NCC KHÁC có ghi số cho cùng model (agent ghi "Nguồn không ghi", phần B của nghiem-thu/luat-dong-co-1512.tsv). Có cho code tự chấm theo số các nguồn đó (khi mọi nguồn cùng một số) không? | Làm việc riêng sau PR này: chấm như tỉ số nén (mọi nguồn trái → không đạt, mọi nguồn thoả → đạt, lẫn → chưa rõ), đo top 30 + lượt lưu trước.
- luat-dong-co-1512 · C4 | không chặn | Ca có thông tin nhưng mâu thuẫn còn "chưa rõ" (14 check: nguồn ghi khác nhau, ví dụ QSZ13-G3 điều tốc / nén, QSL9-G5 xi lanh "6 hoặc 4", 403A-15G2 "3 hoặc 4"; 2 check NCC ghi cả hai kiểu điều tốc: 1104C-44TAG2, 4DW81-23D) — giữ như cũ? | Giữ như cũ (luật đã chốt 13–14/12/2026).
- luat-dong-co-1512 · C5 | không chặn | 12 check không đạt mới có MÃ GẦN GIỐNG có số (vd. 4DX21-45D-YFD10W ↔ 4DX21-45D 17,0:1; 4DX21-53D-HMS20W ↔ 4DX21-53D 17:1; 4TNV98 ↔ 4TNV98-GGE 18,5:1; 6BTA5.9G5 ↔ 6BTA5.9-G2; 12V2000G63 ↔ 12V2000G65; BF6M1015C-LA G1 ↔ BF6M1015C-LAG3A) — giữ không đạt (không gộp mã gần giống) hay thêm ngoại lệ tường minh từng mã? | Giữ không đạt; Khoa nêu mã nào là cùng động cơ thì thêm ngoại lệ tường minh kèm nguồn.
- on-ap-on-tan-sua · C1 | không chặn | Ổn áp: dòng chào không ghi số và model đầu phát không có tờ hãng (fact `sheet`) thì PR A vẫn dùng mọi nguồn khác của model đầu phát như trước (phần lớn là ô ổn áp trên dòng tổ máy của NCC KHÁC cùng đầu phát). Theo C1 "số của chính dòng thắng", số tổ máy NCC khác không phải số của dòng này. Có bỏ nguồn đó (không còn → "cần xác nhận") không? | Đề xuất: có nhưng làm việc riêng (đổi điểm nhiều dòng, đo top 30); trước mắt giữ như PR A. Ghi chú: PR B đã đánh `rowOnly` cho ô δU_st kaihua để không thêm nguồn kiểu này.
- on-ap-on-tan-sua · C2 | không chặn | Ổn tần: vế "lớp G tờ động cơ" của C2 chỉ dùng được lớp G ghi trong ô điều tốc ("Electronic ( ISO 8528 Part1 Class G3)" — younes-bros, genlitec). Tờ hãng Perkins ghi bằng câu "Governing to ISO 8528-5 class G2 with isochronous capability" (17 tờ) chưa có bộ đọc và cần một khoá động cơ mới (chưa có trong `spec-fields.json`). Có thêm khoá + bộ đọc không? | Đề xuất: có, việc riêng sau PR B (thêm trường cần Khoa duyệt; khi có thì ca FG Wilson G3 ↔ Perkins G2 sẽ hiện "nguồn ghi khác lớp").
- on-ap-on-tan-sua · C3 | không chặn | Bước chấm `vregChecks` (config-bot) chưa theo C1: vẫn chỉ đổi check not_met / unclear thành "cần xác nhận AVR khi đặt hàng" khi nguồn ghi lỏng hơn HSMT, không ưu tiên ô của chính cấu hình. Có đồng bộ bước chấm theo C1 không? | Đề xuất: có, PR riêng nhỏ (bước chấm không đổi top 30).
- on-ap-on-tan-sua · C4 | không chặn | fg-wilson ghi lệch chữ: "| Governing Class | IS0 8528 G3" (chữ số 0, fg-wilson n1076 / 1077 / 1078) và "| Governing Class | ISO 8528 3G" (n1068). PR B không đọc hai dạng này. Có đọc bằng ngoại lệ tường minh từng tờ không? | Đề xuất: không (chữ nguồn sai, để trống an toàn hơn).

## Đã hỏi, chờ Khoa đáp (5)
- dung-tich-in3 · C1 | không chặn | Tờ Cummins QSB7-G5 (cummins-engines n1006) ghi "6.69 litre (275 in.3)": 275 in³ = 4,51 L, không khớp 6,69 L, nên bộ đọc mới KHÔNG đọc ô này (hai số không cùng thể tích, giữ "ambiguous" như trước). Đường kính × hành trình của chính tờ (107 × 124 mm, 6 xi lanh) ra 6,69 L. Có cho ngoại lệ tường minh đọc 6,69 L cho đúng tờ này không? | Đề xuất: cho ngoại lệ tường minh (NCC + n + dòng nguyên văn), làm cùng lúc với PR #1738 vì ô này chỉ tới bộ đọc qua makerSourceUses của #1738.
- soat-1723-lan-2 · C2 | không chặn | Bộ lọc "tờ 3 pha + máy chủ hãng" chỉ áp cho tên nối bằng mã hãng. Các khoá trơn có từ trước (S1L2-K1 tờ 1 pha n1076, LSA47.2L9 / M8 tờ depco n1021, S4L1D-D4 / D41 bản chép gfe n1030, S0L2-P1 tờ 1 pha n1077) vẫn nhận tờ đó. Có áp cả cho các khoá này không? | Không làm trong #1723; nếu muốn thì việc riêng, danh sách đã nêu.
- soat-1737 · C1 | chặn: không chặn #1737 | Tờ FG Wilson P26-3SU (n1015, hệ số công suất 1, đầu phát FGL20050, cùng khối kVA 24 / 26 với P26-3S) KHÔNG có trong bảng brochure "24 – 220 KVA RANGE" nên PR để trống số pha; hậu quả: sau PR nó vẫn lọt top 30 của hai gói 20 kVA ba pha (IB2300139360#0, IB2300165519#0, hạng 24, điểm 177) trong khi P26-3S / P26-6S bị loại. Anh có muốn tìm căn cứ riêng cho P26-3SU (ví dụ trang sản phẩm hoặc brochure có dòng "3SU") rồi thêm vào ngoại lệ, hay giữ trống? | đề xuất: giữ trống theo luật "không suy ra"; chỉ thêm khi có nguồn nêu rõ P26-3SU là một pha.
- soat-1742-1752-1753 · C1 | không chặn | Ô lọc Khởi động của tab Động cơ xếp TR2 (Lister Petter, tờ ghi "Starting | Hand (electric)") vào "Điện, không ghi điện áp" vì chữ có "electr"; tờ không nói rõ là khởi động bằng tay hay bằng điện. Có giữ như vậy (cùng bộ đọc với đường NCC) hay xếp những ô có chữ "Hand" vào "Đề tay / giật nổ"? | Đề xuất: giữ nguyên ở #1753; nếu muốn đổi thì PR riêng sửa `startOf` cho cả hai đường (chỉ TR2 đổi trong dữ liệu hiện có).
- soat-1760 · C2 | không chặn | Sau #1760, 17 / 54 gói đổi có InteliLite 4 AMF25 và InteliLite 4 MRS16 hoà hẳn (cùng số đạt, bậc 2, cùng mô-đun); bộ chọn lấy dòng đứng trước theo thứ tự danh sách model nên MRS16 (chỉ khởi động) có thể thắng AMF25 khi HSMT không đòi AMF. Có cần luật phá hoà (vd. ưu tiên loại AMF) không? | Giữ như hiện tại cho #1760; hỏi riêng khi sửa `lowestCtlRows` (cùng PR bỏ InteliDrive, C4 của comap-khe-cam).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (15)
- nghiem-thu/gop-1696-1750.md
- nghiem-thu/luat-dong-co-1512.md
- nghiem-thu/on-ap-on-tan-sua.md
- nghiem-thu/perkins-us-gal-vo-dong.md
- nghiem-thu/quet-trang-tau.md
- nghiem-thu/soat-1696-1750.md
- nghiem-thu/soat-1764-1765.md
- nghiem-thu/soat-sua-nho-1512-3.md
- nghiem-thu/sua-nho-3-tiep.md
- trang-thai/dong-co-loc-gon.md
- trang-thai/on-ap-on-tan-sua.md
- trang-thai/perkins-us-gal-vo-dong.md
- trang-thai/soat-sua-nho-1512-3.md
- trang-thai/sua-nho-3-tiep.md
- trang-thai/web-dot-6-sau-1701.md
