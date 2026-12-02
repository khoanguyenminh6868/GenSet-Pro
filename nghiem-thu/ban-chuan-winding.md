# Bản chuẩn đầu phát: cuộn dây (winding), tờ hãng thắng bản chép TAL, gộp kW làm tròn — PR #1315 (NHÁP)
**KẾT LUẬN: làm đủ 3 việc Khoa duyệt 02/12/2026 + `raw`; nhóm "cùng điều kiện, khác số" 290 → 14; 14 nhóm còn lại đều là làm tròn mà luật "giữ số nhiều chữ số hơn" không chọn được (hai nguồn ghi cùng số chữ số).**
Nhánh `ban-chuan-winding` (commit c0f1a190, từ main 1e24892). PR nháp #1315, chưa merge. Đổi READERS → **cần một lượt Supplier publish sau merge**.
| Việc | Kết quả đo (dựng bản chuẩn main ↔ nhánh trên MỌI 9.836 doc) | Ước của điều tra |
|---|---|---|
| 1. Cột `winding` | 4.903 dòng có cuộn dây (Ratings Book n2001 2.947, tờ riêng 1.956: stamford-avk-china 1.460, wintpower 400, gfe-power 96); 195 dòng có `winding_note`; 0 dòng thêm / mất do cột mới | 2.947 dòng n2001 + tờ riêng; 0 dòng mất |
| 2. Tờ hãng thắng bản chép | bỏ 65 dòng gfe-power n1025 (TAL046 C–H, TAL049 B–E) | ~60 (60 nhóm C2; +5 là nhóm C1 của cùng cặp LS ↔ gfe-power, nay giải bằng luật này) |
| 3. Gộp làm tròn | bỏ 21 dòng tờ riêng (HCI544C 3, HCI544E 3, HCI544F 3, HCI634K 12), giữ số Ratings Book | ~39 (34 sau khi trừ 5 nhóm TAL; 13 nhóm hoà chữ số còn lại) |
| `raw` | 158 dòng Ratings Book đổi từ dòng tiêu đề sang dòng model (mọi dòng mới chứa đúng kVA và kW) | 9 trong 290 nhóm; chưa đo toàn bộ |
Tổng dòng `ratings` 10.725 → 10.639 (−86). Chỉ `ratings` (+ hash) đổi ở 260 doc đầu phát; động cơ 6.299, BĐK 256, tổ máy 229: 0 doc đổi. 0 mục nhiều NCC bị mất.
Nhóm `dup` (luật web/spec-std.js trên bản chuẩn dựng lại): main 290 nhóm / 49 model (khớp điều tra) → nhánh 14 nhóm / 8 model (danh sách ở dưới).
Test: `node --test suppliers/*.test.mjs` 2295 pass / 0 fail (test mới `ban-chuan-winding.test.mjs`); `verify.mjs` 436 bản ghi 0 lỗi; web node test xanh; Playwright `spec-std` + `mobile` (desktop 1280 + mobile 375) 29/29 xanh; toàn bộ Playwright 222 pass / 4 fail — 4 ca `file-transfer.spec.mjs` cũng đỏ y vậy trên main ở máy cloud (môi trường, không do nhánh); CI trên PR: web, suppliers, server XANH.

## CÂU CẦN KHOA QUYẾT
1. **14 nhóm hoà chữ số** (vd PI044F 50 Hz 440 V standby 163/27: tờ riêng 10.5 kW ↔ Ratings Book 10.4 kW, cùng 13.1 kVA): luật đã duyệt không chọn được → hiện cả hai + nhãn "cùng điều kiện, khác số". Lựa chọn: (a) giữ như vậy; (b) hoà thì giữ Ratings Book n2001; (c) hoà thì giữ tờ riêng. ĐỀ XUẤT (b): n2001 là bảng tổng của hãng in đều một chữ số thập phân, 13/14 nhóm là tờ riêng ↔ n2001 (nhóm còn lại: PI044G 13/14 n2001 ↔ tờ riêng 14).
2. **Hiệu suất mất khi gộp**: 21 dòng tờ riêng bị bỏ có hiệu suất (93,7–95,7 %), Ratings Book không ghi hiệu suất → bản chuẩn không còn 21 số hiệu suất đó. Lựa chọn: (a) chấp nhận (đang làm); (b) không gộp khi dòng bị bỏ có hiệu suất mà dòng giữ không có (21 dòng quay lại thành nhóm `dup`). ĐỀ XUẤT (b): giữ được số hiệu suất có nguồn, đổi lại 21 dòng vẫn mang nhãn "cùng điều kiện, khác số".
3. **`winding_note` là khoá thứ hai trong cols** (`winding`, `winding_note`): Khoa duyệt "giữ làm ghi chú"; tôi lưu thành khoá riêng trong dòng, chỉ hiển thị. Nếu Khoa muốn chỉ MỘT cột thì đổi thành chữ trong ô cuộn dây.

## Chi tiết
- Cách đọc cuộn dây: Ratings Book — nhãn "Winding" ở dòng riêng / cùng dòng "TEMPERATURE RISE" / cùng dòng "Standby …"; số cuộn dây là mục ĐẦU của dòng sau nhãn ("311/312/12", "13/14", "25/26/65", "51 (2/3 Pitch)"). Giá trị gặp: 07/17, 13/14, 25/26/65, 27/28, 311, 311/312/12, 312. Tờ riêng — dòng tiêu đề gần nhất phía trên khối RATINGS, không có thì dòng đầu tiên trong tờ ghi "- Winding N" / "Wdg.N" / "<model> Winding N" / "| Winding N" / "| WDG N" (wintpower: "| Hz | Winding 311" ở trang đường cong; WT734C không ghi → null). Bẫy: "| Winding 14 / 0.8 Power | Factor" (tờ 1001 / 1003 / 1007) — "/ 0" là hệ số công suất.
- Cùng điều kiện về cuộn dây (`windingMeets`, dùng cho cả gộp, luật bản chép và cờ `dup`): một bên null hoặc hai bên chung ít nhất một số ("311" ↔ "311/312/12", "311/711" ↔ "311/312/12", "14" ↔ "13/14"); "14" ↔ "311/312/12" là hai điều kiện.
- Lời khuyên "Winding 13/14 is the recommended option for 380V (60Hz)" (n2001 dòng 4763 / 4860 / 4951) gắn vào mọi dòng 13/14 · 380 V · 60 Hz của n2001 (325 dòng bộ đọc, 195 trong bản chuẩn), không dòng khác.
- Luật bản chép (`RATING_COPY_OVER`, `suppliers/spec-standard.mjs`): CHỈ gfe-power n1025 ↔ leroy-somer-fuzhou n1018 / n1020; bỏ dòng bản chép khi có dòng tờ hãng cùng điều kiện mà khác kVA hoặc kW; dòng cùng số hoặc không có đối ứng giữ.
- Gộp làm tròn (`ratingRows`): đếm chữ số theo chữ nguồn (`kWText` của hai bộ đọc Stamford; bộ đọc khác đếm số). HCI634K 50 Hz 400 V 125/40: tờ riêng "904" ↔ n2001 "908.0" (0,44 %) → giữ 908.
- Màn Thông số đầu phát: cột "Cuộn dây (chữ nguồn)" (ẩn khi mọi dòng null, câu dưới bảng "nguồn không ghi: …, cuộn dây"), dấu `*` + câu nguồn nguyên văn dưới bảng; câu ghi chú `dup` thêm "hoặc hai tài liệu làm tròn khác nhau".
- TSV `ban-chuan-winding.tsv` (257 dòng): `bo-ban-chep` 65, `gop-lam-tron` 21 (kèm hiệu suất mất + dòng còn lại), `con-cung-dieu-kien-khac-so` 14, `raw-doi` 158 (từ → sang).
- 14 nhóm còn lại: PI044F 50/440 standby 163/27 (10.5 ↔ 10.4); PI044G 60/380 standby 150/40 (15.8[14] ↔ 15.7[13/14]); PI144H 50/440 standby 150/40, 163/27; S1L2J 50/380 cont 105/40; S1L2Y 50/380 cont 105/40, 125/40; UCI224D 50/440 cont 105/40, standby 150/40, 163/27; UCI224G 50/440 standby 163/27; UCI274G 50/380, 50/400 cont 105/40, 60/480 cont 105/40. Đều kVA bằng, kW lệch 0,1 (≤ 0,96 %).
- Chưa kiểm: bản chuẩn thật trên Supabase (dựng lại từ `suppliers/cn`); Gợi ý cấu hình không đọc cột mới (config-bot chỉ thêm thuộc tính `winding` / `kWText` vào dòng đọc, không dùng).
