# Đợt 5 khảo sát datasheet — 31 NCC chỉ có số trên trang web (phiên con web-dot-5, bắt đầu 12/12/2026 UTC)

**Kết luận đến giờ.** Số "ô ước" của khảo sát (82.759) phần lớn là NHÃN chung cả trang, không phải số của từng model: walter-yangzhou
"thiếu" 7.152 ô nhưng chữ đã lưu chỉ có một thứ đọc được theo luật số là TẦN SỐ (dòng "| 50HZ" ngay trên bảng). Phần còn lại là khối
"Diesel Generator Details" ghi chung (PF 0.8, CE/ISO9001, ồn 60-75 dB, bồn 140-3000L, nhiều mức điện áp) — không lấy (luật: đúng nhãn,
đúng cột, không suy). Cào lại 4 NCC đầu (comappower, victory, jet, agestar) chạy xong, không bị chặn, nhưng bộ đọc hiện tại ra gần 0 ô mới:
trang chi tiết comappower (79 trang "COM-C110…") là tờ dọc mà bộ đọc chưa đọc được → cần PR bộ đọc riêng.

**PR.**
| PR | NCC | Đổi | Độ phủ | Trạng thái |
|---|---|---|---|---|
| #1561 (nháp) 0cf466fd | walter-yangzhou, ettes-power | 1.508 bản ghi: chỉ freq null → 50/60; 0 mất / 0 thêm / 0 đảo vai | frequency walter 0 → 846/854, ettes 0 → 560/577 | CI xanh; top 30: 63 / 1.126 lượt đổi, mọi dòng có lý do |
| #1568 (nháp) 794534ad | minsun-motor, rise-power, acepow-fuan | 634 bản ghi chỉ freq (588 null → 50/60, 46 minsun n109 50 → null) | frequency minsun 49 → 302/340, rise 0 → 11/439, acepow 199 → 200/399 | CI: `web` đỏ do test requests.spec:46 lỗi sẵn của main (PR khác cũng đỏ); top 30: 58 lượt đổi, mọi dòng có lý do |

**Đo cả hai:** spec-diff chuẩn hoá 0 đổi; verify 0 lỗi; quality --check đạt; tab-to-may-so 0 lệch; test suppliers 2.923 / 2.919 đạt, 0 hỏng;
soát chéo dòng có ô Hz/V hoặc kW/rpm: 0 trái chú thích. Top 30 RA chỉ là dòng nay biết 60 Hz + 3 dòng kéo theo luật chọn theo hãng (điểm
không đổi). Danh sách đủ: `web-dot-5.tsv` (bản ghi), `web-dot-5-top30.tsv` (top 30). Bàn giao: `web-dot-5-ban-giao.md`.
Câu 3 cho Khoa: minsun n109 tên trang "50Hz SDEC…" mà bảng thứ hai có đề mục + chú thích "60Hz": chú thích của bảng thắng tên trang
(→ 60, 46 bản ghi)? — Đề xuất: có (chú thích gắn đúng bảng, tên trang là cả trang).

**Ca bỏ, liệt kê (trang tự mâu thuẫn):** ettes n158 (chú thích 60Hz ↔ câu dưới bảng 50Hz/400V), ettes n171 bảng EC-30B6 (chú thích 50Hz
↔ câu dưới "60Hz, 1800rpm"); 16 dòng ghi nguyên văn ở cả bảng 50 Hz và 60 Hz cùng trang (walter n102 / n106 / n107, ettes n143 / n186):
để trống tần số.

**Câu cần Khoa quyết (kèm đề xuất):**
1. Khối thông số CHUNG của trang (walter "Diesel Generator Details": Power Factor 0.8, Certificate CE/ISO9001, Insulation H, IP23;
   ettes câu dưới bảng "Above gensets are based on 50Hz, 1500rpm, 400V, 3 Phases & 4 Wires, Power Factor 0.8"): gán cho mọi model của
   bảng / trang đó không? — Đề xuất: câu dưới bảng ettes ("Above gensets…") là của ĐÚNG bảng trên nó → cho đọc điện áp / số pha / PF bằng
   danh sách tường minh như TABLE_CAPTIONS; khối chung của walter ghi khoảng / nhiều lựa chọn ("60-75 dB", "Single/Three Phase") → không lấy,
   chỉ PF 0.8 và CE/ISO9001 nếu Khoa cho.
2. jet-power / agestar ghi điện áp ở tiêu đề cột ("400V / 50Hz / 1500RPM", "Specification 50HZ 400-230V"): đọc điện áp từ tiêu đề bảng
   cho mọi dòng của bảng? — Đề xuất: có, danh sách tường minh theo bảng (≈ 500 model jet, ≈ 600 agestar).

Việc tiếp (theo thứ tự brief): comappower (bộ đọc tờ dọc trang chi tiết + bản cào mới, giữ số n theo URL), victory-generator, jet-power,
agestar, rồi awt-aiweite / minsun-motor (có dòng chú thích Hz như walter). Chi tiết bên dưới.

## Chi tiết

### Cách kiểm "chữ đã lưu có số mà bộ đọc chưa lấy"
Mỗi bảng `specTables`: tìm dòng đầu trong `sources/<id>/<n>.md`, đi ngược qua các dòng bảng; dòng "|" gần nhất có chữ Hz là chú thích khi
nó có đúng một ô và chỉ một tần số. Chặn thêm: dòng đầu phải duy nhất trong các bảng của trang (khoá của TABLE_CAPTIONS), và câu ≤ 12 dòng
dưới bảng nêu tần số khác thì là mâu thuẫn. Quét 31 NCC đợt 5: 138 bảng ứng viên ở 8 NCC (walter 33, ettes 50, awt-aiweite 19, minsun-motor 21,
acepow-fuan 7, camda 4, rise-power 3, shunfeng 1). jet-power / agestar: Hz đã có ở tiêu đề bảng (freq 512/520, 556/626).

### Độ phủ trước (bản chuẩn, origin/main 8d4f928b), 7 NCC đầu
walter-yangzhou 854 model: power 854, dimensions 853, fuel_100 99, weight 99, frequency 0, còn lại 0.
comappower 636: power 632, fuel 21, còn lại 0. victory-generator 545: fuel_100 435, dimensions 434, weight 374, voltage 32.
jet-power 520: frequency 512, fuel_100 199, dimensions / weight 130. agestar 626: dimensions 613, weight 612, frequency 556, fuel_100 146.
ettes-power 577: power 577, fuel 252, còn lại 0. eastern-lion-fuan 516: power / frequency 516, còn lại 0.

### Cào lại (Actions supplier-crawl, nhánh thử `thu-cao/dot5-<id>`, 12/12/2026 22:49 UTC)
| NCC | run | trang đọc | trang có bảng | lỗi | trước (trang bảng) |
|---|---|---|---|---|---|
| comappower | 49036522969 | 164 | 92 | 2 × 404 | 13 |
| victory-generator | 49036524781 | 238 | 73 | – | 31 |
| jet-power | 49036526481 | 210 | 38 | 8 × 404 | 33 |
| agestar | 49036528176 | 139 | 22 | 1 × 404, 4 × hết giờ (Chromium) | 22 |
Không 401 / 403 / 429 / CAPTCHA. Độ phủ thô của bản cào (chưa ghép số n theo URL) gần như không đổi: comappower 636 → 638 model, 0 trường
mới — trang chi tiết là tờ dọc "| Generator Model | COM-C110 (Super Silent Canopy / Open Frame Optional)" mà bộ đọc chưa ra bản ghi.
