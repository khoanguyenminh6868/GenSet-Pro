# Bàn giao web-dot-5 (đợt 5 khảo sát datasheet) — phiên con dừng ở ngưỡng bộ nhớ, 13/12/2026 UTC

**Xong (PR nháp, không merge):**
- #1561 walter-yangzhou + ettes-power — nhánh `web-dot-5/walter-ettes-hz`, đầu 0cf466fd, CI xanh, top 30 đã đo (63 lượt đổi, mọi dòng có lý do).
- #1568 minsun-motor + rise-power + acepow-fuan (awt-aiweite soát: không đổi) — nhánh `web-dot-5/hz-awt-minsun-acepow-rise`, đầu 794534ad.
  Hai PR cùng nối cuối mảng `TABLE_CAPTIONS` (web/catalog.js): PR gộp sau phải rebase.
- Cách làm cả hai: chữ nguồn có dòng chú thích một ô ngay trên tiêu đề bảng ("| 50HZ", "| … (50Hz, 1500rpm)") → danh sách tường minh
  TABLE_CAPTIONS (test `doc-hz-gtl` kiểm từng dòng với nguồn). Chặn: hai tần số / "50/60" / "Dual" / "both"; câu ≤ 12 dòng dưới bảng ghi
  tần số khác; dòng đầu trùng bảng khác; dòng nguyên văn ở cả bảng 50 và 60 Hz (`captionBoth`, chỉ walter / ettes).

**Đã cào, CHƯA dùng (nhánh thử, giữ lại):** `thu-cao/dot5-comappower` (run 49036522969, 92 trang có bảng, trước 13),
`thu-cao/dot5-victory-generator` (49036524781, 73 / 31), `thu-cao/dot5-jet-power` (49036526481, 38 / 33), `thu-cao/dot5-agestar`
(49036528176, 22 / 22). Không 401 / 403 / 429 / CAPTCHA. Bản cào đánh số lại n (101+): muốn dùng phải ghép giữ số n theo URL như #1504
(suppliers/CLAUDE.md "Cào lại NCC đã có dữ liệu"). Với bộ đọc hiện tại bản cào ra gần 0 ô mới.

**Còn lại, theo thứ tự đề xuất:**
1. comappower: 79 trang chi tiết "| Generator Model | COM-C110 (Super Silent Canopy / Open Frame Optional)" là tờ dọc mà bộ đọc chưa ra
   bản ghi (mã COM-C110 khác dạng COM110C của bảng series: có thể là model mới, không gộp). Có nhãn: Fuel Consumption (100% Load) L/h,
   Open / Silent Type Dimensions, Prime / Standby. Cần: ghép bản cào + bộ đọc tờ dọc này (danh sách tường minh).
2. victory-generator, jet-power, agestar: bản cào thêm ít; cần xem trang mới. jet / agestar ghi điện áp ở TIÊU ĐỀ cột
   ("400V / 50Hz / 1500RPM", "Specification 50HZ 400-230V") → chờ Khoa (câu 2 của báo cáo).
3. camda-generator (4 chú thích), shunfeng-changzhou (1): cùng cơ chế TABLE_CAPTIONS (camda có test theo số n: chạy cả bộ test).
4. 20 NCC đợt 5 còn lại chưa soát (jianghao-genset, nenjo-generator, jinjia-power, jiangchai-xuzhou, elitech-power, stone-power,
   gordon-power, previa-ningde, agg-fuzhou, tellhow-power, waeta-fujian, vantek-jiangsu, mingbang-mbkl, liangzi-yangzhou, suneco-linyi,
   haifeng-taizhou, mamo-power, gtl-power, eastern-lion-fuan, awt-aiweite): quét `gencap` cho ra 0 chú thích Hz ở các NCC này
   (trừ awt: đã có tần số); phần thiếu của chúng là nhãn chung cả trang hoặc trang chưa cào.

**Quyết định đã nhận:** brief điều phối 13/12/2026 (Khoa duyệt đợt 5): không merge, PR nháp 1–4 NCC, luật số nguyên văn.

**Bẫy mới (đã ghi trong mã / PR, nên thêm vào suppliers/CLAUDE.md khi gộp):**
- "Ô ước" của khảo sát là số NHÃN thấy trên trang, phần lớn là khối thông số chung ghi khoảng / nhiều lựa chọn: không dùng để hứa số ô.
- Chú thích "50/60Hz" khớp mẫu `\b60\s*hz\b` → phải loại "50/60" trước khi nhận 60.
- Thêm chú thích có thể XOÁ tần số đang có khi tên trang ghi tần số kia (minsun n109): freqIn(tiêu đề + tên trang + chú thích) thấy cả hai.
- Dòng ghi nguyên văn ở cả bảng 50 và 60 Hz trước đây gộp làm một bản ghi (freq null); gán tần số theo chú thích tách thành hai.

**Công cụ tạm (không commit, ở scratchpad phiên này — viết lại nếu cần):** gencap (sinh ứng viên chú thích), both (dòng ở hai bảng),
freqtsv (diff → TSV + soát ô Hz/V, kW/rpm), phu (độ phủ trường bắt buộc như khao-sat/do-phu.mjs), top30 / why30 (so do-gop, lý do từng dòng).
