# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (7)
- quet-trang-tau · C1 | không chặn | Bỏ 147 trang loại (a) "cả trang là tổ máy tàu" (29 NCC, 1.184 bản ghi catalog, 35 trang có dòng trong top 30 hiện tại, chạm 148 / 1.129 lượt) theo danh sách cột `loai = a` của nghiem-thu/quet-trang-tau.tsv (trừ 22 trang ghi "ĐỘNG CƠ / ĐẦU PHÁT / BĐK / bài viết" ở C2, và mecca n190 / walter n116 đang ở #1764)? | Đề xuất: bỏ hết trong MỘT PR dữ liệu (xoá bảng `cn/` + `specs/` / `datasheets/` theo n + nguồn mồ côi như #1730 / #1764), PR nháp đo top 30 trước ↔ sau.
- quet-trang-tau · C2 | không chặn | 22 trang loại (a) là ĐỘNG CƠ / ĐẦU PHÁT / BĐK / bài viết tàu, không phải tổ máy (14 NCC, 88 bản ghi, 0 lượt top 30; có bản ghi: stone-power n101 61, penlucky n116 / n119 / n120 15, man-engines n104 / n110 10, comap n1020 2): bỏ cùng C1, hay giữ vì đây là dữ liệu động cơ? | Đề xuất: bỏ 7 trang có bản ghi (động cơ mã …-GM / -M của bản tàu, BĐK comap n1020), 15 trang 0 bản ghi bỏ hay giữ đều không đổi Gợi ý.
- quet-trang-tau · C3 | không chặn | elitech-power n174 (trang chủ) lẫn: 3 / 40 dòng là máy tàu ("| EPM80YA-M | Yanmar Marine | … | IMO Tier II | Stamford | Marine |", EPM250CU-M, EPM550PK-M), 37 dòng máy trên bờ. Bỏ đúng 3 dòng đó? | Đề xuất: bỏ 3 dòng bằng ngoại lệ tường minh theo dòng nguyên văn, giữ phần còn lại.
- quet-trang-tau · C4 | không chặn | 17 trang (c) còn lại (hosem n101 / 110 / 119 / 127 / 135 / 136, tecgen n307 / 385 / 473 / 689 / 737, engga n107, shengfeng n105 / n110, zichai n101 / n118, agco n101) là trang danh sách / tìm theo từ khoá có MỘT mục tàu, ≤ 1 bản ghi mỗi trang, 0 lượt top 30. Có xử lý trong việc bỏ trang tàu không? | Đề xuất: không bỏ ở việc này (bảng hosem / tecgen gộp ô nhiều sản phẩm là lỗi khác, để việc riêng nếu cần).
- quet-trang-tau · C5 | không chặn | 8 trang chưa rõ (marathon n1001 catalog "MARINE & HARSH DUTY" 202 bản ghi đầu phát; jichai n101 / n102 động cơ dòng 2000 / 3000 gọi là "marine engine"; hnd-henan n101 động cơ 234 dùng cả 船用主机 lẫn 应急电站; wartsila n101 mục /marine/; interpower n2001 container "DNV versions"; kingway n124 ATEX + DNV; zichai n106 "marine motor set"): giữ nguyên? | Đề xuất: giữ cả 8; riêng marathon n1001 đọc lại PDF xem bảng nào là họ Mariner rồi hỏi lại.
- soat-1748-1763 · C1 | không chặn | Tờ Woodward easYgen-600 / 800 là MỘT tờ chung; 175 trong 361 dòng chữ gán cho cả hai model, kể cả dòng kích thước vỡ cột của model này lọt sang model kia. Có chấp nhận vậy (hiện chưa nơi nào đọc số kích thước BĐK từ các dòng này), hay tách dòng theo model trước khi nối thêm bước đọc? | Đề xuất: chấp nhận cho #1748; ghi bẫy vào `suppliers/CLAUDE.md`, tách khi có bước đọc kích thước BĐK.
- soat-1748-1763 · C2 | không chặn (chỉ liên quan #1763) | Tờ FPT n1001 ghi công suất "kWm (valore netto)" = NET; bản chuẩn lưu không kèm `output` (không gộp, không net). HSMT đòi công suất gộp (gross) có được so với số NET này không? | Đề xuất: giữ như hiện tại (không gắn `gross`), không đoán; chỉ hỏi khi có gói HSMT cụ thể đòi gross so với động cơ FPT.

## Đã hỏi, chờ Khoa đáp (5)
- dung-tich-in3 · C1 | không chặn | Tờ Cummins QSB7-G5 (cummins-engines n1006) ghi "6.69 litre (275 in.3)": 275 in³ = 4,51 L, không khớp 6,69 L, nên bộ đọc mới KHÔNG đọc ô này (hai số không cùng thể tích, giữ "ambiguous" như trước). Đường kính × hành trình của chính tờ (107 × 124 mm, 6 xi lanh) ra 6,69 L. Có cho ngoại lệ tường minh đọc 6,69 L cho đúng tờ này không? | Đề xuất: cho ngoại lệ tường minh (NCC + n + dòng nguyên văn), làm cùng lúc với PR #1738 vì ô này chỉ tới bộ đọc qua makerSourceUses của #1738.
- soat-1723-lan-2 · C2 | không chặn | Bộ lọc "tờ 3 pha + máy chủ hãng" chỉ áp cho tên nối bằng mã hãng. Các khoá trơn có từ trước (S1L2-K1 tờ 1 pha n1076, LSA47.2L9 / M8 tờ depco n1021, S4L1D-D4 / D41 bản chép gfe n1030, S0L2-P1 tờ 1 pha n1077) vẫn nhận tờ đó. Có áp cả cho các khoá này không? | Không làm trong #1723; nếu muốn thì việc riêng, danh sách đã nêu.
- soat-1737 · C1 | chặn: không chặn #1737 | Tờ FG Wilson P26-3SU (n1015, hệ số công suất 1, đầu phát FGL20050, cùng khối kVA 24 / 26 với P26-3S) KHÔNG có trong bảng brochure "24 – 220 KVA RANGE" nên PR để trống số pha; hậu quả: sau PR nó vẫn lọt top 30 của hai gói 20 kVA ba pha (IB2300139360#0, IB2300165519#0, hạng 24, điểm 177) trong khi P26-3S / P26-6S bị loại. Anh có muốn tìm căn cứ riêng cho P26-3SU (ví dụ trang sản phẩm hoặc brochure có dòng "3SU") rồi thêm vào ngoại lệ, hay giữ trống? | đề xuất: giữ trống theo luật "không suy ra"; chỉ thêm khi có nguồn nêu rõ P26-3SU là một pha.
- soat-1742-1752-1753 · C1 | không chặn | Ô lọc Khởi động của tab Động cơ xếp TR2 (Lister Petter, tờ ghi "Starting | Hand (electric)") vào "Điện, không ghi điện áp" vì chữ có "electr"; tờ không nói rõ là khởi động bằng tay hay bằng điện. Có giữ như vậy (cùng bộ đọc với đường NCC) hay xếp những ô có chữ "Hand" vào "Đề tay / giật nổ"? | Đề xuất: giữ nguyên ở #1753; nếu muốn đổi thì PR riêng sửa `startOf` cho cả hai đường (chỉ TR2 đổi trong dữ liệu hiện có).
- soat-1760 · C2 | không chặn | Sau #1760, 17 / 54 gói đổi có InteliLite 4 AMF25 và InteliLite 4 MRS16 hoà hẳn (cùng số đạt, bậc 2, cùng mô-đun); bộ chọn lấy dòng đứng trước theo thứ tự danh sách model nên MRS16 (chỉ khởi động) có thể thắng AMF25 khi HSMT không đòi AMF. Có cần luật phá hoà (vd. ưu tiên loại AMF) không? | Giữ như hiện tại cho #1760; hỏi riêng khi sửa `lowestCtlRows` (cùng PR bỏ InteliDrive, C4 của comap-khe-cam).

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (10)
- nghiem-thu/gop-1696-1750.md
- nghiem-thu/perkins-us-gal-vo-dong.md
- nghiem-thu/quet-trang-tau.md
- nghiem-thu/soat-1696-1750.md
- nghiem-thu/soat-1764-1765.md
- nghiem-thu/soat-sua-nho-1512-3.md
- nghiem-thu/sua-nho-3-tiep.md
- trang-thai/perkins-us-gal-vo-dong.md
- trang-thai/soat-sua-nho-1512-3.md
- trang-thai/sua-nho-3-tiep.md
