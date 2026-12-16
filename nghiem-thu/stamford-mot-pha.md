KẾT LUẬN (stamford-mot-pha, 16/12/2026 ~10:30 UTC; Khoa duyệt C1 cau-hoi/soat-1802-1803-1804.md): ĐÃ SỬA trên nhánh #1803. Ba tờ Stamford PI144G / PI144F / PI144D (n1101–1103, "Dedicated Single Phase") nay mang pha 1; tổ máy 3 pha và HSMT không rõ số pha không còn nhận fact của chúng.
PR #1803 nháp (không merge), nhánh `agy-nap/lo5-stamford`, SHA đầu mới 414ab588ac2b1284432aeee4b9bb7c698422d507 (mã sửa ở fa138d482f14ab4bfda5d1dc91c954084a2d48ba, 414ab588 chỉ thêm bẫy vào suppliers/CLAUDE.md). Gộp origin/main 7fd9c38e88247ada6f16ce43906ba919cf07072e (có #1802 / #1804 / #1815 / #1816) ở bea97d9c7ddfa4b903b89076e5abe5b6c8d890a6.
Cách sửa (không đoán, theo chữ của chính tờ): `stamfordDedicatedSingle(text)` (suppliers/ratings.mjs) = tờ ghi "Dedicated Single Phase generators have 4 ends" VÀ mọi dòng "| Series (V) |" đứng liền trên "| Parallel (V) |", không dòng Star / Delta nào; `sheetPhaseOf` (config-bot.mjs) gán 1 khi `ratingsOf` không ra dòng định mức nào (khối này chưa có bộ đọc) và không dòng nhãn nào ghi số pha. Chữ tự do không xét vì tờ còn câu "three-phase full-wave bridge rectifier" (bộ chỉnh lưu máy kích từ). Không thêm số / dòng `ratings`.
Số liệu chính (tự chạy, so TOÀN BỘ, không lấy mẫu):
- sheetPhaseOf trên 21.058 tệp nguồn: đổi đúng 3 tệp (n1101 / 1102 / 1103: null → 1, "ghi cả hai" giữ false). 7 tờ còn lại của lô: n1100, 1104–1109 giữ 3 (test).
- modelFacts toàn danh mục: 220.248 → 220.248 fact, 5.825 khoá; đổi 21 fact = 7 fact × 3 tờ (eff ×2, insul, ip, overspeed, scirc, vreg), CHỈ trường `phase` (null → 1); bỏ `phase` thì hai bên giống hệt.
- Bản chuẩn (spec-standard --out, trước ↔ sau): 11.765 doc, 0 tệp khác. spec-diff trước ↔ sau và main ↔ sau: 88.118 bản ghi, 0 đổi / 0 mất / 0 thêm, đảo vai 0 → 0.
- Top 30 (do-gop.mjs, CÙNG bidhist tải 16/12 07:19:40Z: 990 gói, 1.129 lượt, 0 lỗi mỗi bên; mỗi cây dùng cn của chính nó):
  · main 7fd9c38e ↔ #1803 trước sửa (bea97d9c): 43 lượt đổi tập top (21 HSMT 1 pha, 17 HSMT 3 pha, 5 không rõ số pha) + 7 chỉ đổi thứ tự.
  · main ↔ #1803 sau sửa (fa138d48): 21 lượt đổi tập top (CẢ 21 là HSMT 1 pha) + 1 chỉ đổi thứ tự; 0 lượt HSMT 3 pha / không rõ pha đổi bất cứ dòng nào.
  · trước ↔ sau sửa: 22 lượt đổi tập top (17 HSMT 3 pha + 5 không rõ pha), 0 lượt HSMT 1 pha đổi. (Soát ước 76 → 45 là số của CẢ ba PR trên main cũ; với main hiện tại phần #1803 là 43 → 21.)
- 44 dòng −297 / −300 "dao động điện áp ±1 %" (23 + 21) ở HSMT 3 pha HẾT (gồm IB2300225452 "Máy phát điện 03 pha 25kVA": sau sửa giống hệt main).
- Giải thích MỌI dòng đổi: 0 chưa giải thích, 0 độ lệch ngoài công thức (chi tiết + tsv bên dưới).
Test: `suppliers/stamford-mot-pha.test.mjs` (4 ca, mới). CI GitHub trên 414ab588: suppliers xanh (3.790 + 293 test, 0 fail; verify đạt; quality không cảnh báo) https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49744652958/job/153241380602 · server xanh https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49744653049/job/153241249952 (lượt trên fa138d48 bị huỷ do push 414ab588, cùng mã).
Câu chờ Khoa: cau-hoi/stamford-mot-pha.md (C1 không chặn: có viết bộ đọc định mức cho khối Series / Parallel của PI144 không — đề xuất để việc riêng, không làm ở #1803).
PR vẫn nháp; điều phối quyết merge sau khi xem số đo.
Tệp: nghiem-thu/stamford-mot-pha.tsv (3.165 dòng: mọi dòng `all` đổi / vào / ra top của ba phép so + 42 dòng FACT + 3 dòng PHA_TEP).
Ai chạy gì: mọi phép ở trên TỰ CHẠY trong phiên (script ở scratchpad, không commit); CI chỉ dùng cho test / verify / quality. Không chạy Sync-DieuPhoi.ps1 (cloud, không PowerShell): commit + push nhánh `dieu-phoi` trực tiếp.









## Chi tiết

### Chứng cứ trong tờ (sources/stamford-avk-china/1101.md; 1102 / 1103 cùng dạng)
- dòng 10: "| Stamford industrial generators meet the requirements of | Dedicated Single Phase generators have 4 ends brought"
- dòng 196–197 (và 205–206): "| Series (V) | 220 | 230 | 240 | …" / "| Parallel (V) | 110 | 115 | 120 | …"; không có "Star (V)" / "Delta (V)".
- dòng 26: "| three-phase full-wave bridge rectifier. The rectifier is | …" — bộ chỉnh lưu của máy kích từ, không phải số pha đầu ra (lý do không dùng chữ tự do).
- `ratingsOf` không đọc khối "| 50Hz | RATINGS" + "| 0.8pf |" + "| Series (V) |" (khác mẫu n1085 "| 50 | Series (V) |" và mẫu "Double Delta (V)") → không dòng định mức → trước đây `free = false`, `sourcePhases` rỗng → null.

### 7 tờ còn lại của lô (không gắn nhầm)
n1100 PI734B, n1104 S5L1D-E4, n1105 S4L1D-F41, n1106 S4L1S-E4, n1107 UCI274H, n1108 UCI274E, n1109 S6L1D-G4: `sheetPhaseOf` = 3 trước và sau; `stamfordDedicatedSingle` = false (không có câu "Dedicated Single Phase", không có cặp Series / Parallel). n1085 S1L2-R1 (một pha mẫu 2024) vẫn 1 qua đường cũ (`ratingsOf`), hàm mới trả false. Test kiểm cả 11 tờ và 5 biến thể thiếu một ý (thiếu câu, Series không Parallel, có Star, chỉ Parallel, chỉ điện áp).

### Top 30 — cơ chế từng dòng (tsv cột `ma` / `ghi_chu`)
Mã: D-PI144 = dòng có đầu phát PI144D / F / G (điểm đổi trực tiếp do fact tờ n1101–1103) · D-LO = dòng có đầu phát của 7 tờ khác của lô · R = điểm dòng KHÔNG đổi, chỉ vào / ra top vì dòng khác đổi điểm (bị đẩy / chọn lại do trần mỗi NCC / động cơ) · ? = chưa giải thích.
Độ lệch điểm hợp lệ = 3 × số khoá fact đầu phát mới (trần 6: 0, 1 hoặc 6 khoá) + spec-wants (ip +20, cách điện +30, dao động điện áp +30 khi đạt; −300 khi trái). Script kiểm mọi dòng `DOI_DIEM` thuộc tập này.
| So | lượt đổi tập top | chỉ thứ tự | lượt `all` đổi | dòng `all` đổi | vào / ra top | phân loại | chưa giải thích |
|---|---|---|---|---|---|---|---|
| main → trước sửa | 43 (1 pha 21, 3 pha 17, không rõ 5) | 7 | 122 | 1.180 (D-PI144 1.180) | 189 / 189 (vào: D 150, R 39; ra: D 14, R 175) | 0 THÊM, 0 BỚT | 0 |
| trước → sau sửa | 22 (3 pha 17, không rõ 5) | 6 | 59 | 781 (D-PI144 781) | 85 / 85 (vào: D 14, R 71; ra: D 62, R 23) | 0 THÊM, 0 BỚT | 0 |
| main → sau sửa | 21 (1 pha 21) | 1 | 63 | 399 (D-PI144 399) | 104 / 104 (vào: D 88, R 16; ra: R 104) | 0 THÊM, 0 BỚT | 0 |
D-LO: 0 dòng ở cả ba phép so (7 tờ ba pha không thêm khoá fact mới cho dòng nào; mọi thay đổi top của #1803 là do PI144x).
Độ lệch điểm (Δ, số dòng):
- main → sau sửa (chỉ HSMT 1 pha, nơi tờ một pha ĐÚNG): +18 ×138 (6 khoá mới, không mục spec-wants), +38 ×97 (+ IP), +48 ×53 (+ cách điện hoặc dao động điện áp), +68 ×103 (+ hai mục), +78 ×2 (+ cách điện + dao động điện áp), +98 ×6 (+ cả ba). Không −300 (HSMT 1 pha không đòi chặt hơn ±1 %).
- trước → sau sửa (HSMT 3 pha / không rõ pha, nơi tờ một pha bị bỏ): −3 ×440 (khoá thứ 6 mới mất; dòng đã có 5 khoá từ nguồn ba pha khác), −30 ×202 (mất "cách điện đạt"), −33 ×95 (cả hai), +297 ×23 và +300 ×21 (HẾT trừ "dao động điện áp ±1 % tờ một pha" trái HSMT, vd. IB2300225452 đòi ±0,5 %).
- main → trước sửa = hợp hai nhóm trên (1 pha: +18…+98; 3 pha / không rõ: +3 / +30 / +33 / −297 / −300).
Lượt HSMT 1 pha đổi top so main (21): IB2300003199#0, IB2300044204#0, IB2300046353#0, IB2300102941#0, IB2400311120#1, IB2400427929#1, IB2400494037#0, IB2500271331#0, IB2600457659#0 … (đủ danh sách trong tsv, `so_sanh = main-nhanh`). Số pha của lượt lấy đúng như do-gop dựng lượt (`runsOf` + `hintsOf` có `sizing`): 9 lượt trong đó chỉ có số pha khi đọc theo phần / cỡ của lượt (vd. "máy phát điện 1 pha và 3 pha").

### Không làm / lưu ý
- Không viết bộ đọc định mức cho khối Series / Parallel của PI144 (bản chuẩn vẫn không có `ratings` của 3 tờ; thêm sẽ đổi `sourceRatings` / makerAlts → đổi Gợi ý ngoài phạm vi): câu C1.
- `eff` của tờ một pha (77.2 / 81.9 …) nay cũng chỉ cho tổ máy một pha (như soát đề xuất).
- HSMT không ghi số pha: theo luật cũ (`phaseFits`: chưa rõ pha thì BỎ fact tờ một pha) nên 5 lượt "không rõ pha" đổi về như main.
- Đo bằng 3 cây (main, trước sửa, sau sửa) chạy tối đa hai cây cùng lúc, trần RSS 5 GB (do-gop chạy tiếp từ tệp phần); một lần OOM khi chạy ba cây, các lượt đã ghi giữ nguyên (dấu nhận dạng khớp).
