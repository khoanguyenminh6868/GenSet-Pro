# Soát độc lập #1418 lần 2 (brochure-nhieu-model, đầu nhánh 62da4a49) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT.** L1 và N1–N3 sửa đúng luật Khoa chốt; mọi số brochure đúng ô nguồn; top 30 0 đổi; CI xanh; gộp origin/main sạch.
- **Số brochure: 1.082 / 1.082 khớp ô nguồn** (so toàn bộ, không lấy mẫu): script soát độc lập đọc lại từng số từ dòng nguồn theo thứ tự cột
  của từng loại bảng và lấy tiêu đề mức GẦN NHẤT phía trên trong chính tệp. Chạy cùng script trên bản lần 1 (cde3267c) bắt đúng 13 số L1
  → script phát hiện được loại lỗi này.
- **Đổi so với lần 1 (cde3267c: 1.130 số → 62da4a49: 1.082):** mất 54, thêm 6, 1.076 số còn lại giống từng byte (model, mức, Hz, rpm, kWm, cột, dòng nguồn).
  - L1: mất 13 prime Mitsubishi bảng "EPA Tier II" (cột "91% Load"): S6R-A2PTAW 541 … S16R-Y2PTAW2-1 1982. 13 standby của bảng đó vẫn còn, đúng ô.
    Dòng "Standby 91% Load Speed" nay là tiêu đề bảng riêng (cột "LOAD%" không ghi số), hàng không còn rơi vào bảng trên.
  - N1: mất 33 prime HD Hyundai 7001 bảng Regulated (Stationary), 20 mã đuôi K / S (DP054CAK … DP372CES): đúng bảng ngay trên câu
    "Prime/Continuous power rating for reference only" (dòng 297). Câu này chỉ có ở HD 7001; Baudouin "PRP Power is for reference only" không khớp mẫu (đúng).
    33 standby của bảng vẫn còn.
  - N2: mất 2 prime Baudouin 7003 (16M33G2250/5^ 1800, 16M33G1750/6^ 1750). Nay 0 số prime của mã "^" ở mọi tờ; 12 số standby mã "^" giữ.
  - N3: 6 số Baudouin 7007 đổi khoá rác 4M06GT20/5A, 25/5A, 35/5A → 4M06GT20/5, 25/5, 35/5 (số giữ nguyên). Không còn mã kết thúc "a" / "ᴬ" / "*".
    Mẫu chỉ áp mã Baudouin `<số>M<số>…/<5|6>a` (test có ca mã hãng khác giữ "a").
  - Hàng bỏ (dropped): +33 (N1) +2 (N2); 10 hàng "^" Baudouin 7001 đổi lý do ("tờ ghi" → "dấu của mã"). 2 hàng rác trước kia ghi "bỏ" (câu chú thích
    "DX37" HD 7001, "35kWm" Mitsubishi) nay không xét tới vì bảng đóng sớm hơn ở dòng có chữ mức — không phải số, vô hại.
- **Top 30: phiên soát tự đo** `suppliers/do-gop.mjs` (origin/main), gốc 2257be40 (main cha của nhánh) ↔ 62da4a49, CÙNG bidhist 2026-12-09T09:32:30Z,
  875 gói / 440 NCC / 995 lượt, 0 lỗi: **995 / 995 lượt giống hệt** (top, điểm top, `all` theo khoá@điểm, dropped, rowflag) → **0 dòng đổi, không có
  dòng nào phải giải thích.** Đúng dự kiến: số brochure chỉ vào `RT.eng` (`kwmOf`, cân bằng công suất), `candidates` không đọc.
- **CI** trên 62da4a49: suppliers / server / web xanh (Supabase Preview skipped). **verify**: 440 bản ghi 0 lỗi, one-source 236 / 0.
  **Test**: `brochure-ratings.test.mjs` 12 / 12; toàn bộ `node --test suppliers/*.test.mjs` trên cây gộp origin/main: 2.553 test, 2.551 qua, 0 hỏng, 2 bỏ qua.
- **Gộp origin/main (83cf35b8, gồm #1430 config-bot, #1438, #1444): sạch**, không xung đột; GitHub báo PR mergeable "clean".
- Câu cần Khoa quyết: không có.
- Danh sách mọi số + 60 dòng đổi: `soat-1418-lan2.tsv`.

## Cách soát
- `dump.mjs` (tạm, không commit): `brochureRatings(text, { isModel: CAT.isCode })` của từng cây trên 11 tệp 7001+ (baudouin 7001–7007, hd-hyundai-infracore
  7001–7002, mitsubishi-engines 7001, perkins 7001); tệp nguồn không đổi giữa cde3267c và 62da4a49. So `sort | comm`.
- `check.mjs` (tạm): Baudouin ESP = ô số 1, PRP = ô 2 sau mã, rpm = ô số cuối (1500 / 1800 → 50 / 60 Hz), tiêu đề phải có ESP PRP / COP PRP;
  HD 7001 12 ô cuối, ESP/PRP 50 Hz = ô 1 / 2, 60 Hz = ô 3 / 4; HD 7002 hai ô tốc độ sau Bore x Stroke ("a / b / c" hoặc "-"), 1500 = ô đầu, 1800 = ô sau;
  Mitsubishi 6 ô (Standby kWm = 1, Prime kWm = 3, rpm = 5, Hz = 6), prime chỉ khi tiêu đề gần nhất là "Standby Prime"; Perkins 7 ô cuối
  (Prime = 1, Standby = 2), Hz theo mục "50 Hz" / "60 Hz".
- Top 30: `NODE_USE_ENV_PROXY=1 node do-gop.mjs <wt> <wt>/suppliers/cn <out> --save-bidhist / --bidhist <tệp ngoài repo>`; bidhist không commit.
