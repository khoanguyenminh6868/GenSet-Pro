# Soát lần 2 PR #1488 (màn Chủ đầu tư) — ĐẠT, SHA 9ab7ae7316346a5afa9ce86d03ac99c67807974e

**Kết luận: ĐẠT. Lỗi chặn B1 đã hết. Còn 3 điểm không chặn (một cái là lỗi 7 chưa hết hẳn).**
Soát đúng đầu nhánh `9ab7ae73…` (đã gộp main 264f8307; main hiện tại eb2f3753 vẫn gộp sạch). Dữ liệu: bidhist thật đọc lại lúc soát (1.623 gói), phép tính riêng viết lại, không gọi hàm tính của PR.

## B1 (giá trúng / giá gói và đ/kVA)
- Viettel: trước "cao nhất 6,4 tỷ/kVA", nay **trung vị 5,9 triệu · thấp nhất 2,7 · cao nhất 12,5** (35 phần); giá trúng / giá gói trung vị 81,6 % (45 phần).
- Toàn bộ 465 phần có đ/kVA: thấp nhất 1,16 triệu, trung vị 7,16 triệu, p95 16,5 triệu, p99 30,3 triệu, **cao nhất 73,4 triệu** (trước 6,4 tỷ). Không còn chủ đầu tư nào có trung vị vô lý (3 chủ đầu tư lần 1 nay không còn đ/kVA hoặc đã đúng).
- **Hai ngoại lai hỏi:** (a) IB2300363458 **73,4 triệu/kVA**: tổ máy phát điện TÀU, ghi bằng kW (4 × 40 kW + 4 × 13,5 kW, đơn giá 2,79 tỷ / 1,67 tỷ mỗi máy); màn đổi kW sang kVA chia 0,8 như `setsOf` dùng chung, nên 267,5 kVA, 19,62 tỷ. Số đúng theo dòng hàng, chỉ là hàng đặc chủng. (b) IB2500509398 **43,2 triệu/kVA**: 2 máy 22 kVA (25 kVA dự phòng) đơn giá 776 triệu / máy + ATS + bơm dầu = 1,9 tỷ; đúng dòng hàng, đắt thật.
- **30 phần ngẫu nhiên** (`.tsv` phần B, mầm cố định): đọc tay từng phần, mẫu số kVA và số máy đúng dòng hàng ở cả 30 (vd. 1 × 30 + 8 × 8 kVA = 94 kVA; 2 × 250 + 400 + 2 × 500 = 1.900 kVA; 405 + 53 = 458 kVA; 1.746 máy 12 kVA; 1.500 kVA khi tên ghi 1.675 dự phòng).
- **Tính lại tự động** từ dòng hàng (kVA ghi trong tên dòng × số lượng): 457 / 465 phần tính lại được; 382 trùng ≤ 1 %. 75 phần lệch đều là do phép tính tay của tôi tính cả dòng dịch vụ "Vận chuyển / lắp đặt máy phát…" như máy hoặc không đọc mô tả dòng; soi từng nhóm lệch thấy PR đúng.
- **Phần được tính có thật là mua máy phát?** Chỉ lĩnh vực HH. Tôi dựng luật riêng (từ đen: điều hoà, thang máy, biến áp, UPS, ống thép, xe, tàu, xây dựng, chống sét…): tập tỉ lệ của tôi 712 phần, PR 665, chung 648. 17 phần chỉ PR giữ: tôi loại oan vì dòng "xe cẩu", "ống thoát khói thép đen", "tháo gỡ điều chuyển máy cũ" (phụ kiện hợp lệ). **Giữ nhầm có thật:** IB2500385135 ("Máy phát điện, hệ thống chống sét": chống sét 599 triệu trên 1,608 tỷ → 31,2 triệu/kVA, ~37 % giá là hàng khác); khoảng 11 phần "mua dầu diesel, xăng E5, lọc, accu" lọt vào tỉ lệ giá trúng (không vào đ/kVA). 2 / 665 phần, không đáng kể.
- **Chiều ngược, 196 phần bị bỏ vì "có hàng khác máy phát":** soi chữ dòng gây loại: phần lớn đúng (thang máy, máy biến áp, UPS, điều hoà, ống thép, bàn làm việc, container, trạm biến áp, màn hình…). **Bỏ oan (mọi dòng "khác" là phụ kiện của tổ máy: giảm chấn, sạc ắc quy, phao báo mức dầu, nước giải nhiệt, ống khói / tiêu âm, đường ống nhiên liệu, MTS…): ước 15–22 / 196 = 8–11 %** (cận trên 22 là luật riêng của tôi, trong đó 7 là chữ khớp nhầm). Bỏ oan chỉ làm mất mẫu, không làm sai số. Không chặn.
- Phần không tính hiện câu lý do trong bảng Lịch sử gói ("Không tính vào thống kê giá: …"), đúng ý.

## Lỗi lần 1
| # | Kết quả |
|---|---|
| 1 Lý do "khác" | **Hết phần lớn.** "Lý do khác" 770 → 360 / 2.816 lượt; chỉ còn 16 lượt chữ xếp hạng / giá ("nhà thẫu xết hạng 2…" sai chính tả, "Không được chọn: Không đánh giá E-HSDT" 7 lượt). 25 chữ có cả "kỹ thuật" và "xếp hạng" đều là "vượt qua kỹ thuật, xếp hạng 2/3" nên xếp rank đúng. |
| 2 Gói đã xoá | **Hết.** Tổng 1.611 → 1.610 gói; Viettel 36 (như danh sách trang), IB2600513216 không còn. |
| 3 Số bấm ≠ số dòng | Giữ theo thiết kế (không soát lại). 342 số bấm ở 4 chủ đầu tư: 0 ra rỗng, chữ số = số nguồn. |
| 4 "Toàn quốc" | **Hết.** 0 nhóm, 0 mục trong ô lọc tỉnh. |
| 5 Phụ đề banner | **Hết.** Đổi thành "Gói đã mời và giá trúng": chữ tới x = 374, sóng bắt đầu x = 556, không chồng. |
| 6 `#cdt/100%` | **Hết.** Không lỗi console, mở màn báo không có gói của "100%". |
| 7 KPI điện thoại | **Chưa hết.** Chữ 15 px không xuống dòng: "3.997,75 tỷ" rộng 145 px trong ô 125 px, "tỷ" bị cắt ở mép thẻ trên 390 px (ảnh `l2-detail-mobile-dark`); "26/08/2026" 132 px > 125 px cũng chạm mép. Máy tính ổn. Đề xuất: cho xuống dòng ("3.997,75" / "tỷ") hoặc rút "3.998 tỷ". |

## Phần còn lại không hỏng
- Chạy lại phép so TOÀN BỘ 792 chủ đầu tư × 13 số = 10.296 ô: **8.712 / 8.712 ô không liên quan B1 khớp** (số gói, đang mở, tổng giá + số gói có giá, gói gần nhất, phần đã mở thầu, nhà thầu / phần, số nhà thầu, công ty mình dự / trúng, số lượt có lý do). 104 ô lệch đều là hai cột ratio (`nRatio` 89, `medRatio` 15) do luật loại phần khác nhau (chiều B1 ở trên), không phải lỗi tính. Lần 1 lệch 1 ô, lần này ô "đang mở" của Viettel không lệch vì gói đã xoá đi.
- Gộp tên: 23 nhóm như lần 1, 0 đổi; không gộp nhầm.
- Trình duyệt thật (máy tính 1366 và điện thoại 390, sáng / tối): 0 lỗi console; không cuộn ngang trang; XSS (tên chủ đầu tư / tỉnh / bên mời thầu / phần / hãng / nhà thầu / lý do chứa `<img onerror>`): không chạy, không thẻ chèn, 0 link `javascript:`; link cũ `#cdt/<tên>`, tải lại ở chi tiết và danh sách, "← Danh sách", mở gói từ màn rồi Esc về đúng chủ đầu tư: đều đúng. Back từ gói mở bằng "tên chủ đầu tư" ở chi tiết gói về lại gói như trước.
- Tải thêm Supabase: vẫn 0 (investor.js không có fetch / collection; dùng `state.bidhist` trang chủ tải sẵn).

## (4) bidprice.js, test, CI, xung đột
- `web/bidprice.js` so với main: **đúng 1 dòng đổi, chỉ thêm tên `lockSigns` vào export**; không bớt tên nào; Gợi ý giá không đổi. Mọi luật mới (HH, hàng khác, kVA bỏ "±") ở `investor.js`, không đụng `kvaOf` / `setsOf` dùng chung.
- CI đúng SHA 9ab7ae73: `web`, `server`, `suppliers` xanh, Supabase Preview skipped. Local: `investor.test.mjs` + `static.test.mjs` 28 / 28, mục script của `spec-readers` 1 / 1.
- Xung đột: với `main` (eb2f3753) **sạch**. Với PR #1490 (`claude/tab-to-may` 9267997b) vẫn xung đột cơ học ở `web/index.html`, `web/vercel.json` (danh sách `no-cache`: giữ cả `investor.js` và `to-may.js`), `suppliers/spec-readers.test.mjs` (`PAGE_SKIP`: giữ cả hai mục). Không xung đột ý nghĩa; người merge sau gộp tay.

## Câu cần Khoa quyết
1. Sửa KPI "Tổng giá gói" trên điện thoại (lỗi 7)? **Đề xuất:** cho xuống dòng; không chặn merge.
2. Phần bị bỏ chỉ vì hàng khác máy phát (~8–11 % là phụ kiện bỏ oan): **đề xuất giữ nguyên** (bỏ oan chỉ mất mẫu, không sai số); thêm vài chữ phụ kiện (giảm chấn, sạc ắc quy, nước giải nhiệt, ống khói / tiêu âm, nhiên liệu) vào `ACCESSORY` khi rảnh.
3. Hàng chống sét / nhiên liệu / lọc lọt vào tỉ lệ giá trúng (~13 / 665): **đề xuất** thêm "chống sét" và chữ nhiên liệu / vật tư tiêu hao vào danh sách loại.
