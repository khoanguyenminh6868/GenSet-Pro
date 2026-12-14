# Điều tốc đọc đúng (dieu-toc-doc-dung, 14/12/2026) — PR #1698 (NHÁP, không merge)
KẾT LUẬN: đã làm đủ 4 điểm Khoa duyệt 14/12; mã ở `feat/dieu-toc-doc-dung` 64c5d6c7 (từ main 6c82e848). Test 3.370 qua / 0 hỏng, verify 0 lỗi, 0 dữ liệu đổi.
- (4) MỘT hàm `govKind` / `govWant` ở `spec-wants.mjs`, config-bot re-export (điện tử = điện tử / electr / ECU / GAC / 电子 / 电喷 / 电控). Không có bản sao trong web (`web/loc-dong-co.js` có bộ đọc riêng cho Ô LỌC tab Động cơ, mục đích khác, không đụng).
- (3) Ngoại lệ tường minh `GOV_EXCEPTIONS` (NCC + n + giá trị nguyên văn): bỏ ô depco-power n2255 / 2256 / 2257, powerpack n202 / 207; younes-bros n1038 / 1039 / 1041 = điện tử. Chỉ đổi cách đọc ở hai bước; bản ghi / bản chuẩn / danh mục web giữ chữ nguồn.
- (2) "NCC ghi cả hai kiểu" = MỘT NCC ghi hai kiểu cho cùng mã (một ô hai chữ, hay hai dòng / hai trang của cùng NCC trái nhau): bước chọn 0 điểm "cần xác nhận: điều tốc (NCC ghi cả hai kiểu)"; bước chấm `confirm` (đặt hàng) + `govBoth`, không `conflict`, không bị loại (kể cả agent ghi đạt / không đạt).
- (1) Ô điều tốc trống + fact `fuelsys` của đúng mã là common rail / HPCR / MCRS / XPI / 共轨 / EUI / EUP (không nguồn hệ nhiên liệu nào ghi bơm cơ) → điện tử ở cả hai bước, như ô ghi điện tử; căn cứ ở `govFuel` (check, `rule: "gov-fuel"`, chỉ khi check chưa rõ / chưa có) và `specBasis` (dòng ứng viên); màn hình không có chữ "suy ra". Có ô cơ khí → chưa rõ. Bơm cơ không suy ra cơ khí.
- G1 / G2 KHÔNG làm; chỗ thêm ghi ở chú thích `govStateOf` (nhánh đầu hàm, trước "cả hai"; mỗi trạng thái mới thêm một nhánh ở `scoreRow` + `govChecks`).

SỐ LIỆU (toàn bộ 6.952 động cơ, không lấy mẫu; chi tiết `dieu-toc-doc-dung.tsv` phần 1):
- 65 động cơ đổi: 52 "NCC ghi cả hai" · 6 theo ngoại lệ (4 chưa rõ → điện tử: 2506A-E15TAG2, 2806A-E18TTAG5, S6B3-PTA, S6B-PTA2; 2 HSMT cơ khí chưa rõ → không đạt: 2206A-E13TAG2 / TAG3) · 7 common rail trống → điện tử (QSK50G7, DP126CAK, DP126CBK, YCMJ12520D40, 4B552C31, LP625EG3, LP665EG4).
- Điểm bước chọn đổi: 48 model chỉ đổi lý do (chưa rõ "khác nhau" → "cả hai", 0 điểm cả trước lẫn sau); 4 model +40 → 0 (2806C-E18TAG1A, BF4M2012C G2, 1104D-44TG2, 4BT3.9-G2); 4 ngoại lệ 0 → +40 (HSMT cơ khí: 0 → −300); 2 ngoại lệ HSMT cơ khí 0 → −300; 7 common rail 0 → +40 (HSMT cơ khí: −300).
- Thống nhất GAC / 电控 / ECU: 0 model đổi riêng vì luật này; 0 gói đổi yêu cầu (267 / 267 như cũ).
- Top 30 (267 gói có yêu cầu điều tốc, 317 lượt, cả hai bên 0 lỗi; bidhist tải 14/12 14:57 UTC): 46 lượt đổi, 45 dòng vào / 45 dòng ra / 43 dòng đổi điểm trong top; 0 dòng không giải thích được. Theo động cơ (số gói): 2806C-E18TAG1A 19, 4BT3.9-G2 7, S6B-PTA2 5, 2806A-E18TTAG5 5, QSK50G7 3, 2506A-E15TAG2 3, 1104D-44TG2 3, LP665EG4 2, BF4M2012C G2 2, S6B3-PTA 1, LP625EG3 1.

KHÁC ĐIỀU TRA (cần Khoa quyết C1):
- Luật "NCC ghi cả hai" viết thành luật chung (một NCC ghi hai kiểu) bắt 52 model, không phải 27 của nhóm G5: thêm 29 model nhóm G1 (5) / G2 (9) / G6 (1) / G7 (14) có NCC tự ghi hai kiểu; thiếu 4 model G5 (WP13D385E200, WP41D100E200, WP41D80E200, WP6D167E200) vì căn cứ "Mechanical or Electrical" của jet-power[135] chỉ là chữ trang, không thành fact. Trong 29 model thêm chỉ 4BT3.9-G2 đổi điểm (+40 → 0, 7 gói top 30; longkai-power[1052] "Mechanical/Electrical", mọi nguồn khác điện tử).
- Common rail: 7 model thay vì 10 của điều tra: TWD1673GE ("UNIT INJECTOR HYBRID" không là EUI theo luật), 12V175PZL1/0 (chữ EUP chỉ ở trang, không thành fact) vẫn trống; YC6C1020D31 đã điện tử từ ô "Electronically controlled unit pump" (như trước).

CÂU CHỜ KHOA: `cau-hoi/dieu-toc-doc-dung.md` — C1 (chặn #1698), C2 (không chặn).

---

## Cách làm, SHA, phép kiểm
- Mã: `feat/dieu-toc-doc-dung` 64c5d6c7 = main 6c82e848 + 1 commit (`suppliers/spec-wants.mjs`, `suppliers/config-bot.mjs`, `suppliers/CLAUDE.md`, test mới `suppliers/dieu-toc-doc-dung.test.mjs`). Không đụng `cn/`, `sources/`, `spec-fields.json`, web.
- Tự chạy (cloud): `node suppliers/verify.mjs` (438 bản ghi, 0 lỗi; one-source 236, 0 lỗi); `node --test suppliers/*.test.mjs` 3.372 test, 3.370 qua, 0 hỏng (2 bỏ qua sẵn). CI của PR: chưa xem (vừa mở).
- Đo trạng thái: script tạm (không commit) nạp config-bot / spec-wants của main (trước) và của nhánh (sau) cùng một lúc, cùng fact `modelFacts` trên `suppliers/cn`; mỗi động cơ: `scoreRow` HSMT điện tử / cơ khí, `govChecks` trên check giả lập not_met / met / unclear / không có. Liệt kê MỌI động cơ có một kết quả khác.
- Top 30: `do-gop.mjs` trên main và trên nhánh, CÙNG bidhist (lọc 267 gói `hintsOf(...).wants.governor` theo mã cũ HOẶC mới; hai bên cho cùng 267 gói), cùng `cn`. Lượt nhánh chạy trên cây làm việc trước khi commit (meta ghi commit 6c82e848 + băm diff); khác 64c5d6c7 chỉ ở một đoạn chú thích `govStateOf`. bidhist lưu ở scratchpad, không commit.

## Luật đã viết (`spec-wants.mjs` `govStateOf`, thứ tự)
1. `govRead`: áp `GOV_EXCEPTIONS` (bỏ ô / đọc ô là điện tử), mỗi ô ra e / m / both (ô hai chữ, `govBoth`) / null.
2. `both`: có NCC mà các ô của nó (sau ngoại lệ) có cả e lẫn m.
3. `conflict`: các NCC khác nhau ghi e và m; hoặc chỉ ô m mà `fuelsys` (hay ô chữ hệ nhiên liệu dưới nhãn điều tốc) là common rail / EUI / EUP.
4. `e` / `m`: mọi ô đọc được một kiểu (ô không đọc được vẫn tính như trước ở `verdictOf`: một ô không rõ giữa các ô trái HSMT → chưa rõ).
5. `e` + `fuel`: không ô điều tốc (trừ ô chữ hệ nhiên liệu), có `fuelsys` CR / EUI / EUP, không `fuelsys` nào ghi bơm cơ / thẳng hàng / PT / rotary. "Electronic Fuel Injection", HPI, "Unit injector hybrid", "Direct injection" không tính.
6. `none`.
Bước chấm (`govChecks`): both → `confirm` / `order` mọi trạng thái (trừ check tờ hãng / bản / nhóm, như cũ), lũy đẳng; e+fuel → `met` / `not_met` byCode chỉ khi check chưa rõ / chưa có; conflict → not_met thành chưa rõ (như cũ, thêm dòng hệ nhiên liệu vào ghi chú khi có). `makerSheetChecks` bỏ ô bị ngoại lệ bỏ.

## Test (`dieu-toc-doc-dung.test.mjs`, 8 test)
- (4) GAC / 电控 / ECU / 电喷 / "Điện tử" = e; ca âm "Mechanical / Electronic", "Woodward", "ECUADOR", "GACX", "cơ khí hoặc điện tử" = null; bước chấm hiểu "điều tốc ECU" và "GAC governor".
- (1) dương: 7 dạng chữ CR / EUI / EUP, bước chọn +40 / −300, căn cứ `basis`, bước chấm met / not_met + `govFuel`, không chữ "suy". Âm: ô cơ khí + CR → chưa rõ cả hai bước; bơm cơ, EFI, HPI, PT, hybrid, direct, in-line → không; CR ↔ bơm cơ trái nhau → không; ô "Woodward" + CR → không; check agent đã chấm giữ.
- (2) dương: một ô hai chữ và hai dòng cùng NCC → 0 điểm "cả hai", bước chấm confirm với 4 trạng thái đầu vào, lũy đẳng, rankConfigs giữ. Âm: hai NCC khác nhau → mâu thuẫn; tờ hãng / bản / nhóm / HSMT nhận cả hai không đụng.
- (3) dương: S6B-PTA2, 2506A-E15TAG2 (bỏ powerpack, younes = e), tờ hãng không còn "nguồn ghi khác". Âm: cùng NCC số nguồn khác, cùng số nguồn giá trị khác, MEUI ở NCC / số nguồn khác vẫn "cả hai"; danh sách đúng 8 mục.

## Top 30: giải thích mọi dòng (TSV phần 2, 133 dòng)
- Dòng của động cơ đổi trạng thái: điểm đổi đúng ±40 (cả hai: −40; ngoại lệ / common rail: +40), không dòng nào đổi khác ±40.
- Dòng không phải động cơ đổi: điểm không đổi; vào / ra vì một dòng của động cơ đổi trong CÙNG lượt lên / xuống (cột giải thích nêu động cơ).
- 0 dòng "KHÔNG GIẢI THÍCH ĐƯỢC", 0 lượt thiếu.
