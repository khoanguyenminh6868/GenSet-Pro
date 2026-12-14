# Điều tốc đọc đúng (dieu-toc-doc-dung, 14/12/2026) — PR #1698 (NHÁP, không merge)
KẾT LUẬN: đã làm đủ 6 điểm (4 điểm brief + (5) G2, (6) G1 điều phối gửi thêm 15:02 UTC, "Khoa duyệt thêm 14/12"). Đầu nhánh `feat/dieu-toc-doc-dung` 41ffdfe3 (từ main 6c82e848). Test suppliers 3.374 qua / 0 hỏng, verify 0 lỗi, 0 dữ liệu đổi.
- (4) MỘT hàm `govKind` / `govWant` ở `spec-wants.mjs`, config-bot re-export (điện tử = điện tử / electr / ECU / GAC / 电子 / 电喷 / 电控). Web không có bản sao (`web/loc-dong-co.js` là bộ đọc riêng của Ô LỌC tab Động cơ, mục đích khác, không đụng).
- (3) Ngoại lệ `GOV_EXCEPTIONS` (NCC + n + giá trị nguyên văn): bỏ ô depco-power n2255 / 2256 / 2257, powerpack n202 / 207; younes-bros n1038 / 1039 / 1041 = điện tử. Chỉ đổi cách đọc ở hai bước; bản ghi / bản chuẩn / danh mục web giữ chữ nguồn.
- (6) G1 Perkins 1103A-33G / -33TG1 / -33TG2, 1104A-44TG1 / -44TG2 (`GOV_MAKER_LINES`, perkins n1031 / 1032 / 1034 / 1037 / 1033 "Woodward electronic governor (LCG2)" dưới "Optional equipment"): HSMT cơ khí → đạt (+40, bước chấm met); điện tử → "cần xác nhận khi đặt hàng" (0, `confirm` order).
- (5) G2 tờ hãng đúng mã ghi MỘT kiểu, nguồn khác ghi kiểu kia → theo tờ hãng ở hai bước (bước chấm `rule: "gov-to-hang"`, ghi đè agent); NCC của dòng đang chào / của cấu hình ghi kiểu kia → "cần xác nhận" (0, `confirm`). Tờ: fact `sheet` (weichai-power n112 / 113 / 114, huachai-deutz n122) + câu tường minh perkins n102 / 103 / 2009 "… governed cassette type fuel injection pump" (403D-11G, 404D-22G cơ; 404D-22TG điện tử).
- (2) "NCC ghi cả hai kiểu" (MỘT NCC ghi hai kiểu cho cùng mã: một ô hai chữ, hay hai dòng / trang trái nhau): bước chọn 0 điểm "cần xác nhận"; bước chấm `confirm` (order) + `govBoth`, không `conflict`, không bị loại. Xếp SAU G1 / G2.
- (1) Ô điều tốc trống + `fuelsys` của đúng mã là common rail / HPCR / MCRS / XPI / 共轨 / EUI / EUP (không nguồn nào ghi bơm cơ) → điện tử như ô ghi điện tử; căn cứ ở `govFuel` / `specBasis`, màn hình không có "suy ra". Có ô cơ khí → chưa rõ. Bơm cơ không suy ra cơ khí.

SỐ LIỆU (toàn bộ 6.952 động cơ, không lấy mẫu; `dieu-toc-doc-dung.tsv` phần 1): 67 động cơ đổi
- G2 theo tờ hãng 11 (đủ 11 của điều tra): điện tử 8 (WP10D200 / 238 / 264 / 320E200, WP6D132 / 152E200, WP13D490E310, 404D-22TG) chưa rõ → HSMT điện tử +40 / cơ khí −300; cơ khí 3 (403D-11G, 404D-22G, BF6L913CD) chưa rõ → HSMT cơ khí +40 / điện tử −300. Dòng của NCC ghi khác tờ (liệt kê ở TSV) → 0 "cần xác nhận".
- G1 Perkins 5: chưa rõ → HSMT cơ khí +40; điện tử 0 "tuỳ chọn, xác nhận khi đặt hàng" (như trước 0).
- NCC ghi cả hai 38: 34 chỉ đổi lý do (0 điểm cả trước lẫn sau); 4 model +40 → 0 (2806C-E18TAG1A, BF4M2012C G2, 1104D-44TG2, 4BT3.9-G2).
- Ngoại lệ 6 (2506A-E15TAG2, 2806A-E18TTAG5, S6B3-PTA, S6B-PTA2 chưa rõ → điện tử; 2206A-E13TAG2 / TAG3 HSMT cơ khí chưa rõ → −300). Common rail 7 (QSK50G7, DP126CAK, DP126CBK, YCMJ12520D40, 4B552C31, LP625EG3, LP665EG4).
- Thống nhất GAC / 电控 / ECU: 0 model đổi riêng vì luật này, 0 gói đổi yêu cầu (267 / 267).
- Top 30 (267 gói có yêu cầu điều tốc, 317 lượt, hai bên 0 lỗi; bidhist tải 14/12 14:57 UTC): 130 lượt / 115 gói đổi, 161 dòng vào / 161 ra / 129 đổi điểm; 0 dòng không giải thích được. Dòng của động cơ đổi: điểm đổi +40 (173), −40 (51), −300 (55: 403D-11G / 404D-22G cơ khí theo tờ ở gói đòi điện tử), 0 (10: vào / ra do dòng khác). Theo động cơ (số gói): 2806C-E18TAG1A 19, WP13D490E310 17, WP10D264E200 16, 403D-11G 16, 404D-22G 14, WP10D200E200 11, WP6D132E200 7, WP10D238E200 7, 4BT3.9-G2 7, WP6D152E200 6, còn lại ≤ 5.

KHÁC ĐIỀU TRA / CẦN KHOA (C1 chặn #1698, C2 không chặn; `cau-hoi/dieu-toc-doc-dung.md`):
- C1: luật chung "một NCC ghi hai kiểu" bắt 38 model: 23 / 27 của G5 + 15 model G6 / G7; thiếu 4 model G5 (WP13D385E200, WP41D100E200, WP41D80E200, WP6D167E200: căn cứ chỉ là chữ trang jet-power[135]). Trong 15 model thêm chỉ 4BT3.9-G2 đổi điểm (+40 → 0, 7 gói top 30).
- C2: common rail 7 model thay vì 10: TWD1673GE ("UNIT INJECTOR HYBRID"), 12V175PZL1/0 (EUP chỉ ở chữ trang) vẫn trống; YC6C1020D31 đã điện tử từ ô của nó.
- G1 / G2 chỉ khớp ĐÚNG khoá mã: "1104A44TG1★" / "1104A44TG2★" (chú thích ettes-power, danh mục giữ là mã riêng) không được áp, theo luật không gộp mã gần giống.

---

## SHA, phép kiểm
- Nhánh: 6c82e848 (main) → 64c5d6c7 (điểm 1–4) → 57cedb4c (G1 / G2) → 41ffdfe3 (suppliers/CLAUDE.md). Tệp: `suppliers/spec-wants.mjs`, `suppliers/config-bot.mjs`, `suppliers/CLAUDE.md`, test mới `suppliers/dieu-toc-doc-dung.test.mjs`. Không đụng `cn/`, `sources/`, `spec-fields.json`, web.
- Tự chạy (cloud, trên 57cedb4c): `node --test suppliers/*.test.mjs` 3.376 test, 3.374 qua, 0 hỏng (2 bỏ qua sẵn); `verify.mjs` (64c5d6c7; lượt sau không đổi dữ liệu / bộ kiểm) 438 bản ghi, 0 lỗi. CI của PR: job `suppliers` của 64c5d6c7 đang chạy lúc viết; xem trang PR.
- Đo trạng thái: script tạm nạp config-bot / spec-wants của main (trước) và nhánh 57cedb4c (sau), cùng fact `modelFacts` trên `suppliers/cn`; mỗi động cơ: `scoreRow` (có mã động cơ, không NCC dòng) HSMT điện tử / cơ khí, `govChecks` trên check giả lập not_met / met / unclear / không có (cấu hình không NCC). Liệt kê MỌI động cơ có một kết quả khác.
- Top 30: `do-gop.mjs` trên main 6c82e848 và trên 57cedb4c, CÙNG bidhist (lọc 267 gói có `hintsOf(...).wants.governor` theo mã cũ HOẶC mới; hai bên cùng 267), cùng `cn`. bidhist lưu ở scratchpad, không commit.

## Thứ tự luật (`spec-wants.mjs` `govStateOf(facts, { model, own })`)
1. `m-opt-e` (G1, theo khoá mã) → 2. `sheet` (G2: mọi tờ đúng mã cùng một kiểu, có nguồn không phải tờ ghi khác; `ownOther` khi NCC trong `own` ghi khác) → 3. `both` → 4. `conflict` (NCC khác nhau trái nhau; ô cơ khí + CR / EUI / EUP) → 5. `e` / `m` (ô không đọc được giữa các ô trái HSMT vẫn → chưa rõ, như `verdictOf` cũ) → 6. `e` + `fuel` → 7. `none`. Ngoại lệ áp trong `govRead` trước mọi bước. `makerSheetChecks` bỏ ô bị ngoại lệ bỏ. Bước chấm: G1 / G2 theo tờ ghi đè agent (trừ bản / nhóm); both → confirm mọi trạng thái; e + fuel chỉ khi check chưa rõ / chưa có; conflict → not_met thành chưa rõ (như cũ).

## Test (`dieu-toc-doc-dung.test.mjs`, 12 test)
- (4) GAC / 电控 / ECU / 电喷 / "Điện tử" = e; âm: "Mechanical / Electronic", "Woodward", "ECUADOR", "GACX", "cơ khí hoặc điện tử" = null.
- (1) dương 7 dạng CR / EUI / EUP, hai bước, căn cứ; âm: ô cơ khí + CR → chưa rõ; bơm cơ / EFI / HPI / PT / hybrid / direct / in-line; CR ↔ bơm cơ; "Woodward" + CR; agent đã chấm giữ.
- (2) một ô hai chữ, hai dòng cùng NCC → 0 điểm, confirm, lũy đẳng, rankConfigs giữ; âm: hai NCC khác nhau → mâu thuẫn; tờ hãng / bản / nhóm không đụng.
- (3) S6B-PTA2, 2506A-E15TAG2, tờ hãng; âm: số nguồn / giá trị khác, MEUI chỗ khác; đúng 8 mục.
- (6) 5 mã (có / không gạch), HSMT cơ khí met mọi trạng thái đầu vào, điện tử confirm; âm: 1104A-44T, 1106A-70TG1, "1104A44TG1★".
- (5) WP10D200E200: theo tờ, NCC dòng ghi khác → cần xác nhận; bước chấm theo cấu hình; câu Perkins 404D / 403D; âm: hai tờ trái nhau, mọi nguồn cùng kiểu tờ, không tờ, tờ của mã khác; tờ thắng "cả hai" của nhà lắp ráp ngoài cấu hình.
- Câu tường minh có nguyên văn trong `sources/perkins/<n>.md`, khoá mã = `CAT.keyOf`.

## Top 30: giải thích mọi dòng (TSV phần 2)
- Dòng của động cơ đổi trạng thái: điểm đổi đúng mức luật (+40 / −40 / −300; 0 khi chỉ vào / ra).
- Dòng không phải động cơ đổi: điểm không đổi; vào / ra vì dòng của động cơ đổi trong CÙNG lượt (cột giải thích nêu động cơ).
- 0 dòng "KHÔNG GIẢI THÍCH ĐƯỢC", 0 lượt thiếu.
