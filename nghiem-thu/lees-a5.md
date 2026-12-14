# lees-power a5: công suất 14 tờ lệch dòng (PDF đợt 3 phần A — 14/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- PR nháp **#1705** `pdf-dot-3/a5` (base main f7b34c49 = sau #1688), đầu nhánh **698b40d9**. **CI xanh** (suppliers, spec-diff, web, server): https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49333254386.
- Việc (điều phối 14/12 theo Khoa): đọc công suất 14 tờ lees có đủ kVA và kW nhưng lệch dòng. Cách làm: `LEES_POWER` trong catalog.js liệt kê TỪNG tờ: dòng nguyên văn + số kVA / kW mỗi mức. Mức chỉ nhận khi hai dòng có đúng một lần trong khối công suất đầu trang (trước dòng tần số), số khớp, kW = 0,8 × kVA (sai ≤ 1 %), kVA standby = số trong tên máy, prime < standby. Chỉ chạy khi cách đọc 4 cặp cũ không ra; không nới bộ đọc chung.
- **Đọc được 10 tờ, 30 ô**:
  - Hai mức: n1524 LSV660S3-E 660 / 528 + 600 / 480; n1549 LSC200S3-E 200 / 160 + 180 / 144; n1550 LSC220S3-E 220 / 176 + 200 / 160; n1551 LSC250S3-E 250 / 200 + 225 / 180; n1552 LSC275S3-E 275 / 220 + 250 / 200 (mẫu "| kVA | 200" / "| Standby | 160" / "kW" / "| kVA | 180" / "| Power | Prime | 144" / "| Pf.0.8 | kW").
  - Chỉ standby (tờ không in số prime): n1347 LSC275S3-6 275 / 220, n1434 LSC680S3 680 / 544, n1437 LSIC825S3 825 / 660 ("| Prime | kVA" + "| kW | /" hay "N/A"); n1511 LSC688S3 688 / 550 ("| Prime | kVA" + "| Power | kW" không số); n1456 LSSM2500S3 2500 / 2000 (prime: chữ thô chỉ có "| Power | kW | 1800", thiếu kVA → để trống, câu C1).
- **Để trống 4 tờ**: n1403 LSP70S3-6 (in 71 / 57, tên máy 70 → trượt điều kiện tên), n1467 LSP88S3-E và n1556 LSP200S3-E (dòng "| Standby | 64" / "| Standby | 144" = 0,8 × kVA PRIME; kW standby 70.4 / 160 đứng sau: ô lệch thứ tự, không ghép lại theo tỉ lệ), n1530 LSIM650S3 (650 / 520 in cho cả hai mức).
- **So trước ↔ sau mọi giá trị lees** (script riêng `vdiff.mjs`, main ↔ a5): 971 → 971 bản ghi, **0 đổi, 0 mất, thêm đúng 30 ô công suất** của 10 tờ trên; NCC khác không đụng. Mọi số có nguyên văn ở dòng liệt kê (kiểm trong code + `check.mjs`: 7.291 giá trị, 0 thiếu). Bảng web lees cùng tổ máy (n110 / n111 / n113) không ghi công suất → không có gì để mâu thuẫn.
- Kiểm: CI xanh trên 698b40d9 (trọn bộ test suppliers + verify + quality + spec-diff + web, lấy từ CI); tự chạy: tab-to-may-so 0 lệch ở 10 loại, test a2–a5 qua (a5 mới: `pdf-dot-3-a5.test.mjs`).
- **Top 30** (do-gop, bidhist 13:26:44Z 14/12, 990 gói / 1.129 lượt, 0 lỗi; main f7b34c49 ↔ a5 698b40d9): **0 / 1.129 lượt đổi**. Ngoài top 30: 130 lượt có dòng lees VÀO danh sách đầy đủ, đúng 10 tờ trên (LSC275S3-E 39 lượt, LSC200S3-E 34, LSV660S3-E 25, LSC275S3-6 19, LSC220S3-E 18, LSC250S3-E 17, LSC688S3 / LSIC825S3 9, LSC680S3 5, LSSM2500S3 4); 0 dòng ra, 0 dòng NCC khác.
- Câu chờ Khoa: `cau-hoi/lees-a5.md` (3 câu, không chặn): C1 prime LSSM2500S3 2250 kVA (có ở bản chữ -layout, chưa có leaflet), C2 LSP70S3-6 71 ↔ 70, C3 ghép lại ô lệch thứ tự LSP88S3-E / LSP200S3-E.
- Bị chặn: không. Không tải lại trang lees, không gọi API tốn tiền.

## Chi tiết
- Dòng nguyên văn từng tờ: xem `LEES_POWER` (catalog.js, trên `SHEET_FORMATS.push` của leesLS). Test: 10 tờ đúng công suất, 4 tờ `power` trống, sửa một số trong dòng → mức đó bị bỏ.
- LSSM2500S3: bản `-layout` (nhánh `pdf-dot-3/tai`, `LSSM2500S3-aidnp…__40e8398c.layout.txt`) in "Standby kVA 2500 / kW 2000 / 2250 / Prime kVA 1800 / kW 50" — cột lệch cả ở bản này (1800 cạnh "Prime kVA", 50 cạnh "kW"), nên không đọc theo vị trí; 2250 × 0,8 = 1800 đúng là prime. Chỉ nạp khi có ngoại lệ ghi nguồn riêng (C1).
- Script tạm: `nghiem-thu/pdf-dot-3-script/a4/` (vdiff, check) + `a3.sh`.
