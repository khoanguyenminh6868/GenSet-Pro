# Khảo sát 95 giá trị "chưa chuẩn" của bản chuẩn (spec-value-check, main e0ba3716)

**Kết luận.** Chạy lại `node suppliers/spec-value-check.mjs --out …` trên origin/main e0ba3716 (03/12/2026, 60 s): 340.812 giá trị, 69 sai,
**95 chưa chuẩn** (y số lần trước), 0 cần xác nhận. 95 ca chia 10 nhóm theo nguyên nhân; chỉ **3 nhóm (43 ca) chuẩn hoá được có căn cứ**,
52 ca còn lại nên để lại (nguồn không ghi đơn vị / tự mâu thuẫn / Khoa đã chốt giữ). Không sửa code, không mở PR.

| Nhóm | Trường | Ca | NCC (nguồn) | Nguyên nhân | Đề xuất |
|---|---|---:|---|---|---|
| P1 | power_kwm | 41 | xinhengxin-fujian n105 | dòng đơn vị "(KW)" của tiêu đề nhiều tầng không thẳng cột | **(b) ngoại lệ tường minh 1 bảng → kW** |
| P2 | power_kwm | 17 | beidou-yangzhou n101 | nguồn không ghi đơn vị cột "Engine Power" | (c) để lại |
| P3 | power_kwm | 4 | ettes-power n143 / n145 | unitspec, Khoa 24/11/2026 | (c) để lại |
| P4 | power_kwm | 1 | hanyang-weifang n107 HY-2400 | dòng tự mâu thuẫn rated 2673 > standby 1940 | (c) để lại (hoặc b, Khoa chọn) |
| G1 | governor | 26 | legapower n110 | "Electronic/M", K2 Khoa 30/11/2026 | (c) để lại |
| G2 | governor | 1 | aosif n1101 | "G-Drive Governor" (tên dòng máy, không phải kiểu) | (c) để lại |
| A1 | aspiration | 2 | aosif n1026 / n1032 | ô cắt "Turbocharged and", K1 Khoa 30/11/2026 | (c) để lại |
| A2 | aspiration | 1 | powerpack n113 | nguồn tự mâu thuẫn "Natural Turbocharged & Aftercooled" | (c) để lại |
| A3 | aspiration | 1 | longkai-power n1124 | "Supercharged non-intercooled" chưa có trong `same` | **(a) thêm vào same.turbo — cần duyệt** |
| I1 | insulation | 1 | senci-jiangsu n113 | "H 级" (级 = cấp) chưa có luật | **(a) mở luật chu-class nhận "<chữ> 级"** |

**Làm đủ 3 đề xuất: 95 → 52** (P1 −41, A3 −1, I1 −1); rủi ro sai ca khác 0 trên dữ liệu hôm nay (mục 3). Đủ 95 ca: `chua-chuan-95.tsv`.
**Câu cần Khoa duyệt** (mỗi câu có đề xuất):
1. P1 xinhengxin n105 (41 giá trị): ghi cột "Engine Power" là kW theo dòng đơn vị "| (KW) | (mm/kg) | (mm/kg)" (3 ô ↔ 3 cột cần đơn vị còn
   lại: Engine Power, Open type, Soundproof type) bằng NGOẠI LỆ TƯỜNG MINH bảng này? — Đề xuất: **CÓ, ngoại lệ tường minh, không viết luật chung**.
2. A3 "Supercharged non-intercooled" (WP2.3D33E200) → `turbo`? — Đề xuất: **CÓ** (bảng `same` đã ánh xạ 增压 = turbo; "non-intercooled" khớp
   turbo không làm mát khí nạp). Nếu Khoa coi supercharger cơ khí ≠ turbo thì để lại.
3. I1 "H 级" → `H` bằng cách mở luật `chu-class` (spec-standard.mjs) nhận "H 级" / "H级"? — Đề xuất: **CÓ** (级 nghĩa là cấp, như "Class H").
4. P4 hanyang HY-2400: để lại (đề xuất), hay fixspec ghi 2673 kWm KHÔNG ghi mức (tiêu đề con nguồn ghi "(kW)" cho cả hai cột)? — Đề xuất: **để lại**.
5. P2 beidou (17): để lại; có muốn giao việc tìm tờ hãng Shangchai cho các mã SC… / 6WTAA35… để có công suất có đơn vị không? — Đề xuất: **không ưu tiên**.

Danh sách đủ 95 ca: `nghiem-thu/chua-chuan-95.tsv` (nhóm, NCC, n, bảng, dòng, model, giá trị, raw, ô nguồn, dòng nguồn, nguyên nhân, đề xuất).

---

## 1. Cách làm

- `git checkout origin/main` (e0ba3716), `node suppliers/spec-value-check.mjs --out <scratch>`; lọc `level == "chua-chuan"` của `violations.jsonl`:
  63 `engine.power_kwm` (luật `thieu-don-vi`, giá trị ở cột `figure`), 27 `engine.governor`, 4 `engine.aspiration`, 1 `alternator.insulation`
  (luật `ngoai-danh-sach`). Không lấy mẫu: mọi ca đều đối chiếu với bảng `suppliers/cn/<id>.json` và tệp nguồn `suppliers/sources/<id>/<n>.md`.
- Không mở lại trang web / PDF gốc.

## 2. Từng nhóm

### P1 — xinhengxin-fujian n105, bảng 4 (41 ca, power_kwm)
Tiêu đề (tệp nguồn dòng 77–80, nguyên văn):
```
| Model | OUTPUT POWER | Frequency (HZ) | Engine Model | Engine Power | Cylinder No. | Open type | Soundproof type
| Prime Power | Standyby Power
| (KW) | (mm/kg) | (mm/kg)
| (KW/KVA) | (KW/KVA)
| GF-C20 | 20/25 | 22/28 | 60 | 4B3.9-G11 | 26 | 4 | 1750x850x1260/620 | 2250x1000x1300/900 | GF-C20
```
Nguyên nhân: `soleUnit` của spec-norm chỉ gán ô đơn vị khi cả tiêu đề có đúng MỘT tiêu đề nhận loại đơn vị đó; "KW" có cả ở "(KW/KVA)" của
Prime / Standby nên Engine Power mất đơn vị (đã ghi ở suppliers/CLAUDE.md "CÒN chưa chuẩn có lý do"). Căn cứ đơn vị: dòng "(KW) | (mm/kg) | (mm/kg)"
có 3 ô, đúng bằng 3 cột còn thiếu đơn vị theo thứ tự (Engine Power, Open type, Soundproof type); "(mm/kg)" chắc chắn là hai cột kích thước / khối
lượng (ô "1750x850x1260/620"), nên "(KW)" chỉ có thể là Engine Power. Đây là suy từ vị trí của chính nguồn, không theo độ lớn.
Đề xuất (b): ngoại lệ tường minh (NCC + n + dòng tiêu đề nguyên văn) ở `catalog.js` / spec-norm cho cột này. KHÔNG đề xuất luật chung
"dòng đơn vị gán theo cột còn thiếu": quét `cn/` có 8 bảng có dòng tiêu đề chỉ gồm ô đơn vị trong ngoặc, 1 bảng có hai dòng như vậy, và đúng
1 bảng có "(KW)" trơn cạnh "(KW/KVA)" (chính bảng này) — luật chung không đáng rủi ro cho 1 bảng. Sửa được: 41 / 41.

### P2 — beidou-yangzhou n101, bảng 0 (17 ca, power_kwm)
Ô nguồn: "| Genset Model | Genset Power (KVA) | Engine Model | Engine Power | Diemension (MM) | Weight (KG)" / "| Rated | Backup"; dòng
"| BD-S18 | 18 | 20 | 4Z2.3-G11 | 20/23 | …". Cả tệp (154 dòng) không ghi đơn vị cho cột Engine Power. Độ lớn ("1103/1213" cho máy 1.000 kVA,
"285/319" cho SC9D340D2) gợi ý HP, nhưng luật cấm đoán theo độ lớn → (c) để lại. Chỉ xong được bằng nguồn khác (tờ hãng Shangchai, NCC xác nhận).

### P3 — ettes-power n143 (3) + n145 (1)
"Max Power (kW/Hp)" với MỘT số (3311, 2590) và "Engine Power (kW/Hp)" với "507/580" (không phải cặp kW/HP: 507 × 1,34 ≠ 580). Đây là
`unitspec` Khoa chốt 24/11/2026 (`catalog.js` ROW_EXCEPTIONS): (c) để lại. (5 dòng unitspec ra 4 giá trị vì ET-3438 trùng giá trị ET-3250.)

### P4 — hanyang-weifang n107, HY-2400 (1 ca)
Nguồn: tiêu đề "| Engine power |…" + "| Rated Power (kW) | Standby Power (kW)", dòng "| HY-2400 | YC16VC4000-D31 | 2673 | 1940 | 16 | …".
Rated > standby: dòng tự mâu thuẫn, catalog bỏ tiêu đề con nên mất đơn vị và mức. Đơn vị kW nguồn ghi rõ, nhưng không biết số nào là mức nào.
Đề xuất (c) để lại; phương án khác (b) fixspec ghi 2673 kWm không mức (1940 cũng không mức) — Khoa chọn (câu 4).

### G1 — legapower n110 (26 ca, governor)
"Electronic/M" ở cột điều tốc của bảng 25 / 26; cùng tệp có "M" trơn (dòng 43–61, BF4M2012…). K2 Khoa 30/11/2026: không ghi riêng electronic.
(c) để lại.

### G2 — aosif n1101, QSK60-G3 (1 ca)
"| Governor | G-Drive Governor": G-Drive là tên dòng động cơ phát điện, ô không nói điện tử / cơ khí. (c) để lại (không suy ra electronic).

### A1 — aosif n1026 (QSB5.9-G33), n1032 (QSB6.7-G31) (2 ca)
"| Aspiration | Turbocharged and" rồi "| Air | Recommended minimum" (ô khác). Tệp không có chữ "aftercooled" (chỉ "Maximum intercooling system
resistance"). K1 Khoa 30/11/2026: không `o-cut`, không ghép. (c) để lại.

### A2 — powerpack n113, 6M16G2D0/S (1 ca)
"| Aspiration | | Natural Turbocharged & Aftercooled": nguồn tự mâu thuẫn. (c) để lại; không chọn một vế.

### A3 — longkai-power n1124, WP2.3D33E200 (1 ca)
"| Aspiration | Supercharged non-intercooled". `same.turbo` của spec-fields.json đã có "增压" (chữ Trung thường dịch là supercharged) và
"Turbocharged&No-Intercooling". Đề xuất (a): thêm đúng chuỗi "Supercharged non-intercooled" vào `same.turbo` (spec-fields.json do Khoa duyệt).
Không thêm "Supercharged" trơn: kc-generatorset có "Supercharged Intercooler" / "Supercharged, intercooled" (n101, n102, n108, n114, n124) — các
ô đó hiện không ra giá trị aspiration nên không đổi, nhưng nếu sau này đọc thì phải xếp vào turbo_aftercooled, việc riêng.

### I1 — senci-jiangsu n113, SC314G300D7 (1 ca)
"| 绝缘等级 | H 级 | 功率因素 | 0.8 滞后". 级 = cấp; `chu-class` (spec-standard.mjs ~dòng 84) chỉ nhận "class H" / "H class".
Đề xuất (a): thêm vế `([A-Z])\s*级` vào regex đó (giữ `enumMatches` kiểm chữ cái là F / H).

## 3. Rủi ro (kiểm trên toàn bộ dữ liệu)

- (a) I1 và A3 chỉ chạy khi giá trị CHƯA khớp giá trị chuẩn; giá trị đang chuẩn không đi qua nhánh đó. Danh sách 95 là MỌI giá trị chưa khớp
  của bản chuẩn hôm nay, trong đó chỉ đúng 1 ô insulation có 级 và 1 ô aspiration có "Supercharged" → mỗi luật đổi đúng 1 giá trị, 0 giá trị khác.
- (b) P1 là danh sách tường minh một bảng → đổi đúng 41 giá trị power_kwm (figure → kwm). Cần đo khi làm: `spec-diff`, `quality --check`
  nếu đụng `catalog.js` / spec-norm; bản chuẩn không vào `candidates`, nhưng nếu sửa ở `catalog.js` thì `enginePowerOf` / `modelFacts` có thể
  đọc thêm số kW → phải đo top 30 (theo PHIEN-CON.md). Làm ở lớp bản chuẩn (như `unitCellOf` của chuan-hoa-329) thì không đụng config-bot.
- Số "sai" (69) không thuộc phạm vi việc này.
