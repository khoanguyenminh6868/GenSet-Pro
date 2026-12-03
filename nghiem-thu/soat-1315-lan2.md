# Soát độc lập lần 2 — PR #1315 (ban-chuan-winding d9ece2f0, đã gộp main e0ba3716) — 03/12/2026
**KẾT LUẬN: ĐẠT về mã, số liệu và test — CHỜ KHOA 1 CÂU trước merge: quyết định (1) "hoà chữ số giữ Ratings Book" áp 0 / 14 nhóm vì đụng quyết định (2).**
Lỗi A, B, C của soát lần 1 đã hết. Mọi số tác giả báo khớp số đo độc lập. Không thấy lỗi mã. CI trên d9ece2f0 xanh (web, suppliers, server), PR nháp, mergeable clean.

| Kiểm (MỌI bản ghi, không lấy mẫu) | Kết quả đo |
|---|---|
| Bộ đọc trước (2131f6c3) ↔ sau, 9.232 tệp `sources/**/*.md`, 7.116 dòng | đổi đúng 64 dòng, chỉ `winding`: 32 stamford-avk-china n1070 "311" → "311/312"; 32 wintpower n1015 null → "312"; 0 dòng thêm / mất, 0 tệp khác đổi |
| (a) Lỗi A | HCI634K bản chuẩn: 32 dòng n1070 đều "311/312" (0 dòng "311") |
| (a) Lỗi C | WT734C bộ đọc ra "312" cho 32 dòng; chưa có doc trong danh mục (0 dòng trong bản chuẩn) — như soát lần 1 |
| (a) Lỗi B | HCI634K 50 Hz 400 V liên tục 125/40: hai dòng 1135/904 (hiệu suất 95.5, n1070) và 1135/908 (n2001), cả hai mang nhãn "cùng điều kiện, khác số" — không còn gộp |
| Bản chuẩn nhánh trước sửa ↔ nhánh (9.830 doc) | 4 doc đổi (HCI544C/E/F, HCI634K): −20 dòng (HCI634K "311") +41 (20 dòng đó "311/312" + 21 dòng không còn gộp); 10.639 → 10.660; 0 doc khác đổi băm |
| (d) Bản chuẩn main ↔ nhánh (9.830 doc) | 260 doc đổi, chỉ `ratings`; 10.725 → 10.660: 10.660 dòng khớp main ở mọi trường trừ cột mới; 65 mất = đúng 65 dòng gfe-power n1025 (copyDrop), mỗi dòng có dòng leroy-somer-fuzhou n1018/n1020 cùng điều kiện khác số (65/65); 0 dòng thêm. Trong 10.660: 4.924 có `winding`, 195 có `winding_note` (đúng câu n2001, đều 13/14 · 380 V · 60 Hz), 158 đổi `raw`; 0 khoá khác đổi |
| (b) Luật hoà → Ratings Book | Đo phản chứng: bỏ riêng điều kiện hiệu suất trong `ratingRows` → roundDrop 35 (21 ít chữ số + 14 hoà), dup 0. Có điều kiện hiệu suất → roundDrop 0, dup 35. Cả 35 dòng lẽ bị bỏ là tờ riêng CÓ hiệu suất, dòng giữ (n2001) KHÔNG; 0 dòng n2001 bị bỏ. Lời tác giả đúng |
| (c) 35 nhóm dup / 12 model | 21 nhóm "ít chữ số, giữ vì hiệu suất" (HCI544C 3, HCI544E 3, HCI544F 3, HCI634K 12) + 14 nhóm "hoà chữ số, giữ vì hiệu suất" (PI044F 1, PI044G 1, PI144H 2, S1L2J 1, S1L2Y 2, UCI224D 3, UCI224G 1, UCI274G 3) = đúng 14 nhóm của báo cáo gốc; "khác cuộn dây": 0 (luật `windingMeets` không đánh dấu); "khác thật": 0 |
| Màn (DOM, bản chuẩn THẬT của 12 model) | mỗi dòng dup có chip "cùng điều kiện, khác số" ở cột Nguồn (70 / 70 dòng), mỗi khối tần số có dup một câu ghi chú `.rdupnote` "… có thể khác cách nối hoặc hai tài liệu làm tròn khác nhau; xem tài liệu gốc." (14 khối = số khối có dup); dòng tờ riêng hiện hiệu suất, dòng n2001 "nguồn không ghi" |
| (e) Test | suppliers 2.319 (2.317 pass, 2 skip, 0 fail); web spec-norm + static + shim 236; web/api 221; bot 183; `verify.mjs` 436 bản ghi 0 lỗi; Playwright `spec-std*` 53 / 53 (gồm desktop 1280 + mobile 375); spec DOM tạm 12 / 12 (không commit) |

## CÂU CẦN KHOA CHỐT (trước merge)
Khoa duyệt 02/12 cả (1) "14 nhóm hoà chữ số giữ Ratings Book" và (2) "không gộp khi dòng bỏ có hiệu suất". Cả 14 nhóm hoà đều là tờ riêng CÓ hiệu suất ↔ n2001 không có, nên (2) chặn (1) ở mọi nhóm: màn hiện cả hai số, 35 nhóm dup (không phải ~21 như khi duyệt hai câu riêng). Tác giả tự chọn (2) trước và ghi "không có câu bắt buộc" — tôi cho đây là câu bắt buộc vì (1) Khoa duyệt cho đúng 14 nhóm này.
- (a) Giữ như nhánh: 35 nhóm dup, giữ 35 số hiệu suất có nguồn (14 số mới giữ: 82.2–93.0 %). Không sửa mã.
- (b) Hoà thì Ratings Book thắng cả khi tờ riêng có hiệu suất: 21 nhóm dup, mất 14 số hiệu suất. Sửa 1 điều kiện trong `ratingRows` + test.
- ĐỀ XUẤT (a): lý do Khoa chọn (2) ("giữ số hiệu suất có nguồn") áp y hệt cho 14 nhóm hoà; khi duyệt (1) chưa ai biết cả 14 dòng tờ riêng có hiệu suất.

## Chi tiết
- Mã sửa (2131f6c3 → d9ece2f0): `ratings.mjs` nhận "N and M" / "N | and M" → "N/M" và dòng chỉ gồm "Winding N"; `spec-standard.mjs` thêm `RATING_BOOK` + nhánh hoà + điều kiện hiệu suất. Đọc từng dòng, đúng ý ba quyết định; nhánh hoà là mã đúng nhưng với dữ liệu hôm nay không chạy (test tổng hợp có phủ).
- Quy tắc mới "dòng chỉ gồm Winding N" không đổi tệp nào khác ngoài wintpower n1015 (các tờ stamford có dòng "WINDING 311" đã có tiêu đề gần hơn).
- Ghi nhận nhỏ (không lỗi): báo cáo tác giả ghi "9.830 tệp nguồn" — đó là số doc bản chuẩn; tệp nguồn là 9.232.
- Màn: câu ghi chú dup không nói "dòng có hiệu suất là tờ riêng" — người đọc thấy qua cột Hiệu suất và Nguồn; không đổi được nếu không có quyết định mới.
- Sau merge cần một lượt Supplier publish (đổi READERS), như soát lần 1.
- Cách đo: script tạm ở scratchpad phiên soát (`dump.mjs` dựng `standardOf` + `ratingsOf` thật trên mọi `suppliers/cn`, cho main / nhánh trước sửa / nhánh / nhánh bỏ điều kiện hiệu suất; `ana.mjs`, `ana2.mjs`, `reader.mjs`; spec DOM `zz-soat-dup.spec.mjs` đã xoá). TSV `soat-1315-lan2.tsv`: 61 dòng bản chuẩn đổi (nhánh trước sửa ↔ nhánh) + 70 dòng của 35 nhóm dup (loại, dòng nào lẽ bị bỏ nếu không có luật hiệu suất).
