KHÔNG ĐẠT — #1604 `pdf-edge/fg-wilson` a28265d151dcda86effe84fcfbf0358abb8f99af (soát độc lập 13/12/2026, main 36491f64 đã nằm trong nhánh); đạt khi bỏ ô nén n1030 / n1032 / n1065 (điều phối báo tác giả đang sửa: soát lại trên SHA mới)

**Kết luận**
- KHÔNG ĐẠT vì MỞ LOẠI do ô nén của tờ fg-wilson mâu thuẫn MỌI nguồn khác (luật chặn của brief). Đây cũng là điều tác giả nêu ở `hoan-tat-3-pr.md` mục (a); tôi tự đo độc lập và chứng minh bằng phản thực.
- MỞ LOẠI: **259 dòng ở 6 lượt** (tác giả 186: ít hơn vì cách đếm dòng 50 / 60 Hz trùng khoá; số lượt và nguyên nhân giống nhau). Nguồn gốc: (1) `n1030` P90-3S (và n1032) 1104C-44TAG2 nén **"18.3:1"** ↔ 18.23 / 18.2 của 18 NCC khác (agg-power, depco-power, fdk-energy, genlitec, powerpack, sanq-power …): không NCC nào ghi 18.3 → 230 dòng ở 3 lượt (IB2300165131 122, IB2300340905 103, IB2400325367 5). (2) `n1065` P2500-1P 4016-61TRG3X nén **"13.0:1"** ↔ pauway-tianjin "12.8:1" (nguồn khác duy nhất) → 29 dòng ở 3 lượt (IB2300119452 13, IB2400100405 13, IB2500092506 3).
- Phản thực (cây tạm, ô nén vô hiệu, đo lại 6 lượt, cùng bidhist): bỏ "18.3:1" → mở loại của 3 lượt 1104C về **0**; bỏ hai ô "13.0:1" của tờ 4016-61TRG3X (dòng 11201 / 11271 của `cn/fg-wilson.json`, gồm n1065) → 3 lượt còn lại về **0**. Vậy MỞ LOẠI chỉ do các ô nén này; bỏ chúng bằng danh sách tường minh (như `KP_SPEC_SKIP` của #1644) là đủ, dòng tờ và tệp nguồn giữ.
- Lỗi soát lần trước (`soat-1604-1605-1606.md`) đã sửa đúng chưa:
  1. landtop-fuzhou n1037 mất bore / dung tích / xi lanh: **đã hết**. So bản ghi theo NỘI DUNG toàn bộ 438 NCC main ↔ nhánh: NCC khác **0 đổi, 0 mất, 0 thêm**; fg-wilson +170, 0 mất. spec-diff: 0 đổi, 8 "mất" + 178 thêm = chỉ fg-wilson, 8 "mất" là đổi số bảng n2001+ (nội dung không mất).
  2. Dung tích tròn ("61.1"): **đã hết**: 0 / 178 bản ghi tờ mang dung tích. 4 dòng 5016-E61TRG3 (IB2300233670) vẫn rời ứng viên nhưng vì lý do khác: nén "13.8:1" một nguồn của tờ fg-wilson (n1076–1078) — LOẠI MỚI liệt kê dưới, đề xuất giữ.
  3. Tổ máy hai dòng (web + tờ): **đã giảm mạnh** nhờ #1637 / #1653 trên main: top 30 nhánh có ~**5 lượt** còn dòng web + dòng tờ cùng động cơ mà tên tổ máy có ở cả hai (ước theo tên bản ghi; tác giả đếm 6 cặp / 4 lượt), trước 23 lượt. Chưa về 0 (IB2200046063 / IB2300067330 P12-1S 403A-15G2, IB2300080302 / IB2300369012 P1250-1M, IB2500198459 / IB2500390999 403D-15G). Không chặn; tác giả đã đưa vào câu hỏi (c).
- Phần gộp main (kích thước thập phân chỉ cho fg-wilson, `sheetGates`): không đổi NCC khác — 0 NCC khác đổi theo nội dung (westinpower n1001 của #1628 giữ như main); `dims` chỉ chạy khi `supplierId === "fg-wilson"`.
- Kiểm cơ bản: verify 0 lỗi; quality --check qua; tab-to-may-so 0 lệch; test suppliers 3.283 / 3.285 đạt (2 bỏ qua, 0 hỏng); web/test 322 / 322; spec-diff chỉ fg-wilson; gộp thử main: main 36491f64 đã trong nhánh, sạch.
- Top 30 (cùng bidhist 1.630 doc tải 20:55 UTC; main 36491f64 ↔ a28265d1; **cả 1.129 lượt / 990 gói, 0 lượt lỗi**): **210 lượt đổi top** (khớp tác giả 210); vào 360 / ra 362 (tác giả 360 / 362), đổi điểm 41 (41), 1.736 dòng đổi hạng giữ điểm (1.736) — **số của tác giả đúng từng con số, dùng lại được**. Giải thích: dòng tờ fg-wilson vào 270, dòng bảng cũ / tờ ra 232, NCC khác cùng động cơ / đầu phát vào 50 / ra 35, ranh top 30 vào 40 / ra 95, đổi điểm 41 (điểm khoá động cơ / đầu phát): **0 dòng không giải thích**.
- LOẠI MỚI (dòng rời `all`, 74 dòng; tác giả 98 theo cách đếm khác), TẤT CẢ do ô MỘT NGUỒN của tờ fg-wilson (không NCC nào khác ghi ô đó → liệt kê, không chặn): 2806A-E18TAG1 39 (nén 14.5:1, xi lanh "6 IN LINE", n1057), 1103D-33G3 14 (xi lanh "3 IN LINE", nén 19.25:1, n1014), 2806A-E18TTAG6 8 (nén 14.0:1, n1049 / n1063), 404D-22G1 5 (nén 23.3:1, n1008), 5016-E61TRG3 8 (4 dòng IB2300233670 + dòng cùng khoá; nén 13.8:1, n1076–1078). Danh sách từng dòng ở `.tsv` (`loai-moi`).

**Câu cần Khoa quyết (đề xuất kèm)**
1. Bỏ ô nén n1030 / n1032 (18.3:1) và n1065 (+ ô 13.0:1 cùng mã của tờ 4016-61TRG3X khác) bằng danh sách tường minh: ĐỀ XUẤT bỏ (bắt buộc để ĐẠT; cùng loại lỗi #1644).
2. Các ô một nguồn làm loại (74 dòng, 5 mã động cơ): ĐỀ XUẤT giữ (luật số một nguồn, như #1620 / #1647).
3. Tổ máy hai dòng còn ~5 lượt: ĐỀ XUẤT xử lý ở việc riêng (gộp dòng tờ vào dòng web cùng tổ máy ở `candidates`), không chặn #1604.

## Chi tiết
- `.tsv`: `mau-thuan-nguon:*` (ô nén / dung tích / xi lanh của tờ ↔ NCC khác), `mo-loai` (259), `loai-moi` (74), `top30:*` (mọi dòng vào / ra / đổi điểm + giải thích; `doi-hang` là số dòng đổi hạng cùng điểm mỗi lượt).
- Cách đo: `do-gop.mjs` (bản sao có lọc lượt cho phản thực, ngoài repo); gốc / nhánh dùng chung bidhist; không API tốn tiền.
- Nếu tác giả đẩy SHA mới bỏ các ô nén: cần soát lại (chạy lại spec-diff + đo top 30 + kiểm MỞ LOẠI = 0); kết luận này chỉ cho a28265d1.
