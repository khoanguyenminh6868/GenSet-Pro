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

Câu 1 cho Khoa: khối thông số CHUNG (walter "Diesel Generator Details": PF 0.8, CE/ISO9001; ettes câu dưới bảng "Above gensets are based on
50Hz, 1500rpm, 400V, 3 Phases & 4 Wires, Power Factor 0.8") gán cho mọi model của bảng / trang? — Đề xuất: câu dưới bảng ettes là của ĐÚNG
bảng trên nó → đọc điện áp / số pha / PF bằng danh sách tường minh; khối walter ghi khoảng / nhiều lựa chọn → không lấy (trừ PF 0.8, CE nếu cho).
Câu 2: jet-power / agestar ghi điện áp ở tiêu đề cột ("400V / 50Hz / 1500RPM", "Specification 50HZ 400-230V"): đọc cho mọi dòng của bảng?
— Đề xuất: có, danh sách tường minh theo bảng (≈ 500 model jet, ≈ 600 agestar).
Việc tiếp: xem `web-dot-5-ban-giao.md` (comappower tờ dọc + ghép bản cào, victory, jet, agestar, camda / shunfeng).

## Chi tiết (sau 30 dòng tóm tắt)

### Top 30 #1561 (trả lời soát soat-1561-1567 mục 4)
Số: đo của tôi (main 8d4f928b, bidhist 23:09Z) 63 / 1.126 lượt đổi; đo của soát (main 9d60dd9c, bidhist 23:45Z) 55 lượt. Hai lượt soát nêu được
tái hiện ĐÚNG trên cây main 9d60dd9c và 9d60dd9c + #1561 (chỉ 2 gói của bidhist), có ghi vết từng lần `take` (bản ghi vết ở scratch, không commit).
Luật liên quan (dòng theo `suppliers/config-bot.mjs` ở main 9d60dd9c): `choose` chạy hai lượt, kết quả là lượt luật B có 5 dòng đầu của lượt A ghim
(:3082, `PIN_TOP = 5` :2529); lượt lấp chung `pick(rows, max, { models: capOn })` :3061; trong `pick` có luật B :2993–3004: một dòng chỉ được chọn khi
model của nó có số dòng đã chọn ≤ `least` = số dòng ÍT NHẤT của mọi model cùng hãng còn dòng mở điểm > 0 (:2998, :3001), trừ dòng "NCC mới" của
model chưa đủ `B_MIN_SUPPLIERS = 2` NCC (:3000, :2532). Dòng 60 Hz không có trong `rows` của gói 50 Hz (bị lọc trước khi chọn).
1. **IB2400475109#0** (vào rcg-power S12HPTA|S6L1DE4 244, ra mecca-power 5008AE30TAG2 156): ở main, dòng ettes S12H-PTA-S (khoá S12HPTAS, điểm 145,
   n159, tần số trống) là model Mitsubishi CHƯA có dòng nào → `least`(Mitsubishi) = 0, nên dòng S12HPTA thứ ba (rcg 244; đã có stone 269, rcg 247) không
   qua :3001 dù điểm cao; dòng ettes điểm 145 thấp hơn dòng thứ 30 (156) nên chính nó cũng không được chọn — nó chỉ CHẶN. #1561 cho n159 tần số 60
   (chú thích "Models List of Mitsubishi Gensets (60Hz, 1800rpm)") → dòng ra khỏi `rows` → `least` = 2 → rcg 244 vào (:3003 qua :3061), dòng điểm thấp
   nhất (mecca 156) ra. Vết: main `TAKE B … rcg-power S12HPTA 247` rồi hết chỗ; nhánh thêm `TAKE B 3003<3061 rcg-power S12HPTA 244`, bỏ mecca 156.
2. **IB2500291421#0** (ra ettes S6RPTA 224, yongcai YC6C820LC21 167, kaihua DC13093A0273 165, voltgent DC13093A0273 165; vào acepow S6R2PTAC 251,
   rcg S6R2PTA 229, eastpower S6RPTA 180, jianghao S6RPTA 175). Ở main, Mitsubishi có dòng ettes S6A3-PTAA-S (khoá S6A3PTAAS, 160, n159) là model chưa
   có dòng → `least` = 0 suốt lượt: Mitsubishi chỉ nhận 6 dòng "NCC mới" (fdk + sanq S6R2PTAC, rcg + wintpower S6R2PTA, ettes + comappower S6RPTA; vết
   `LEAST Mitsubishi 0 fresh …` ×6), các dòng thứ ba (acepow 251, rcg 229, jianghao 175) chờ, chỗ cuối về hãng khác (yongcai 167, kaihua / voltgent 165).
   #1561: ettes n159 bảng 60 Hz → cả S6RPTA (ES-575) lẫn S6A3PTAAS (ES-600 / ES-625) ra khỏi `rows`. Mitsubishi còn S6RPTA 1 dòng (comappower) →
   eastpower S6RPTA vào như "NCC mới" (:3000); `least` lên 1 rồi 2 → rcg S6R2PTA (1 ≤ 1), acepow S6R2PTAC và jianghao S6RPTA (2 ≤ 2) qua :3001; ba
   dòng điểm thấp nhất của hãng khác ra. Vết nhánh: `LEAST Mitsubishi 1 count rcg-power S6R2PTA`, `LEAST … 1 fresh eastpower-genset S6RPTA`,
   `LEAST … 2 count acepow-fuan S6R2PTAC`, `LEAST … 2 count jianghao-genset S6RPTA`.
Kết luận: cả hai lượt đổi chỉ vì dòng ettes nay biết là 60 Hz rời `rows`; mã #1561 không đụng `config-bot.mjs`. Nhận xét cho điều phối (không sửa ở
đây): luật B để một dòng ĐIỂM THẤP của model chưa có chỗ (dưới dòng thứ 30) chặn các dòng điểm cao hơn của cùng hãng — dòng chặn không bao giờ
vào top nên tác dụng chỉ là nhường chỗ cho hãng khác. Nếu không đúng ý Khoa thì `least` chỉ nên tính model có dòng còn với tới top (việc riêng).

### Ca bỏ, liệt kê (trang tự mâu thuẫn)
ettes n158 (chú thích 60Hz ↔ câu dưới bảng 50Hz/400V), ettes n171 bảng EC-30B6 (chú thích 50Hz ↔ câu dưới "60Hz, 1800rpm"); 16 dòng ghi
nguyên văn ở cả bảng 50 Hz và 60 Hz cùng trang (walter n102 / n106 / n107, ettes n143 / n186): để trống tần số. #1568: minsun n105 GF-C25,
n109 GF-S15, acepow n101 APYD-20 / YND485D, n233 (dòng ngay dưới bảng ghi tần số kia); rise n106, awt n102 ("50/60Hz").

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
