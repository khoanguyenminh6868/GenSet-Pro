# Đo gộp lượt 9: #1245 (lượt 2), #1252, #1263 (+ cây tích hợp)

Phiên ĐO của điều phối, 30/11/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo và tiêu chí như lượt 8 (`do-gop-luot-8.md`; lượt 6 mục 2, 3). TSV: `nghiem-thu/do-gop-luot-9-pr.tsv` (20.474 dòng, cùng cột với lượt 8: bước đo, lượt, loại, NCC, động cơ, đầu phát, băm khoá dòng, hạng / điểm trước và sau, PR, nhóm, cơ chế, **nguyên văn dòng nguồn trong `cn/`** (`n…` + tổ máy; dòng nhiều khối nối bằng ` ¦ `), quy về (bước tích hợp)). Kết quả nén (5 trường `top`, `topScore`, `all`, `dropped`, `rowflag`) ở nhánh mồ côi `do-gop-luot-9-ket-qua` (004c95c9).

## Kết luận từng PR

Gốc là `main` **c1b7476e** (#1256, `origin/main` mới nhất lúc bắt đầu; cả ba nhánh PR đã gộp main này, 0 commit sau). Mỗi PR được gộp `--no-ff` riêng vào gốc: cả ba sạch. Cây tích hợp có **1 xung đột** (#1245 ↔ #1252, mục 1), giải bằng giữ cả hai phía.

| PR | Nhánh (đầu đo) | Đổi ở `all` | Đổi ở top 30 | Kết luận |
|---|---|---:|---:|---|
| **#1245** tờ dọc V3 lượt 2 (tần số, kubota Z482 / D1005 / V1305) | `buoc-3-to-doc` (769489d6) | 1.982 dòng / 603 lượt | **1.256 dòng, 109 lượt / 98 gói** | **Merge được về cơ chế, cần Khoa quyết một điểm.** **3 máy kubota 60 Hz của lượt 8 đã HẾT khỏi top 30 gói 50 Hz: 0 dòng tần số khác HSMT trong top 30 ở mọi lượt** (lượt 8: 50 dòng / 27 lượt). 184 dòng bản ghi mới (16 bản ghi, đối chiếu nguồn 16 / 16). D722 +16 (26 dòng top), YC6MK350LD20 bị loại theo số đông (14 dòng ra top), như lượt 8. Tần số của chính dòng: chỉ lees-power 60 Hz rời `all` (644 dòng-lượt), 0 dòng ở top. Luật `freq` thứ hai: **0 bật / 0 tắt** (bidhist không có lượt HSMT 60 Hz, mục 4.1). Còn **J324 (n125, tần số để trống vì tên trang ↔ dòng mâu thuẫn) vào top 30 ở 6 lượt HSMT 50 Hz** (điểm cần quyết 3). 0 chưa giải thích. |
| **#1252** bộ đọc H (`altPhase`, `altitude`) | `buoc-4-h` (6814a54c) | 27.831 dòng / 785 lượt | **8.849 dòng, 750 lượt / 640 gói** | **Merge được.** Mọi dòng đổi điểm đúng **+3** (27.831 / 27.831 ở `all`, 0 lệch): 27.801 do `altPhase`, 30 do `altPhase` + `altitude` (HLF400, 5 → 7 loại, trần 6). **Ngoài +3 đó không dòng nào đổi**: 0 bản ghi đổi, 0 dòng-lượt `dropped` đổi, `rowflag` không đổi; `breaker` / `battery` / `standards` / `ambient` / `overload` không vào `modelFacts` (xác nhận bằng số đo). Rộng vì `modelFacts` theo model đầu phát dùng chung mọi NCC (90 model đầu phát ở top). 0 chưa giải thích. |
| **#1263** ô động cơ cgm-italia (FPT / Kohler / Rehlko) | `buoc-3-cgm-fpt` (661312f7) | 248 dòng / 118 lượt | **207 dòng, 30 lượt / 27 gói** | **Cơ chế đúng, cần Khoa quyết hai điểm.** 36 dòng cgm-italia mới vào top 30 (16 bản ghi); **điểm +60 hãng đúng ở 120 / 120 dòng cgm mới** có trong chẩn đoán. Trong 28 dòng-lượt rời top ở lượt 8 (1 lượt không còn trong bidhist), **8 trở lại, 19 không**: v20R 10 (hãng **Rehlko chưa có nước** nên khoá KSD1403TCA bị lọc khỏi danh mục gói G7 / G7EU / G20), 600F 2 (CURSOR16TE1W bị loại dung tích theo số đông 15,9 L), 7 do trần 4 dòng / NCC (dòng cgm mới khác điểm cao hơn chiếm chỗ). green-power: KDI2504TCR / KDI1903TCR nay hãng Kohler nên **vào top 30 ở 8 lượt gói G7 / G7EU (9 dòng)**; KSD1403TCA (Rehlko) chỉ +60 ở `all`. 0 chưa giải thích. |

**Tương tác.** Cây tích hợp **không có dòng nào chỉ đổi khi gộp** (mục 5). Ba PR cộng điểm độc lập: #1245 thêm +16 cho D722, #1252 thêm +3 `altPhase`, #1263 thêm bản ghi mới.

**Chờ Khoa (mục 6):** (1) #1263 Rehlko: gộp vào Kohler / thêm nước / chấp nhận (v20R mất 10 lượt G7 / G7EU / G20); (2) #1263 hãng Kohler / Rehlko lan sang green-power (9 dòng vào top 8 lượt G7 / G7EU); (3) #1245 J324 n125 tần số trống vào top 6 lượt HSMT 50 Hz; (4) #1245 luật `freq` gói 60 Hz chưa đo được (bidhist 0 lượt 60 Hz); (5) #1252 chấp nhận +3 `altPhase` ở 8.849 dòng top / 750 lượt; (6) PR merge sau trong cặp #1245 / #1252 gộp tay `verticalSheet` (mục 1).

## Tóm tắt số liệu

| Cây | Commit đo | Lượt đổi top | Gói | Dòng top đổi | Dòng `all` đổi | Chưa giải thích | RAM đỉnh |
|---|---|---:|---:|---:|---:|---:|---:|
| `main` | c1b7476e | gốc | | | | | 2.739 MB |
| main + #1245 | 49809b0d | 109 | 98 | 1.256 | 1.982 | 0 | 2.455 MB |
| main + #1263 | 42cf254b | 30 | 27 | 207 | 248 | 0 | 2.909 MB |
| main + #1252 | f71c7f2c | 750 | 640 | 8.849 | 27.831 | 0 | 3.389 MB |
| tích hợp 3 PR | 23d25033 | 828 | 705 | 10.162 | 30.043 | 0 | 2.723 MB |

- **Bidhist:** mọi cây dùng MỘT bản, tải 30/11/2026 12:37:06 UTC: 1.623 doc, 877 gói máy phát, 996 lượt (813 lượt HSMT ghi 50 Hz, 183 không ghi, **0 lượt 60 Hz**), 436 NCC. Mỗi cây 0 lượt lỗi. (Lượt 8: 928 gói / 1.057 lượt; số gói đổi theo bidhist và bộ lọc của main mới, không so trực tiếp số tuyệt đối với lượt 8.)
- **Cách chạy:** hai đợt. Đợt 1 là gốc, #1245, #1263 (2.544–2.611 s, ~43 phút). Đợt 2 là #1252 và tích hợp (2.910–2.924 s, ~49 phút).
- **Sự cố:** không có lần khởi động lại nào, không chạy tiếp (`chayTiep` 0 ở cả 5 cây).

## 1. Gộp nhánh

- Ba cây đo riêng: gộp `--no-ff` sạch.
- Cây tích hợp (gộp theo thứ tự #1245, #1252, #1263): **xung đột ở `web/catalog.js`, hàm đọc tờ dọc (`verticalSheet`)**, ngay sau khối công suất prime / standby (#1263 gộp sau đó sạch).
  - Phía #1245: sau dòng `sp = saneSpecs(...)` thêm đọc tần số tờ dọc (`freqHits` + `vFreqLines`, chặn khi ghi cả 50 lẫn 60, `clash` với tên trang), thay dòng cũ `const freq = freqIn(lines.join(" "), true)`.
  - Phía #1252: thay vòng `seen` bằng bản có `MULTI` (`more`: khoá `ambient` giữ nhiều giá trị), `sp` gộp `more`; vẫn giữ dòng `freq` cũ.
- **Cách gộp để đo:** lấy hợp của cả hai, không chọn bên nào: khối `seen` / `MULTI` / `sp` của #1252, tiếp theo khối tần số của #1245 (bỏ dòng `const freq = freqIn(…)` cũ, đúng như #1245 đã thay). Hai thay đổi chạm hai việc khác nhau của cùng đoạn.
- Kiểm cây tích hợp: các test của ba PR và test bị đổi (`bang-doc-1`, `buoc-3-cgm-fpt`, `buoc-3-to-doc`, `buoc-3-to-doc-tan-so`, `buoc-4-h`, `spec-diff-tsv`, `web/test/spec-norm`): **248 / 248 đạt**.
- **PR merge sau (trong cặp #1245 / #1252) phải gộp tay đúng như vậy** (tôi không đẩy bản gộp lên nhánh PR nào).

## 2. Cách đo

- Lệnh: `NODE_USE_ENV_PROXY=1 node do-gop-x.mjs <cây> <cây>/suppliers/cn <out> --bidhist <bản chung>`.
- `do-gop-x.mjs` là bản sao `suppliers/do-gop.mjs` của main c1b7476e (có chạy tiếp, in RAM đỉnh). Phần tính giữ nguyên; chỉ ghi thêm tệp chẩn đoán (như lượt 8):
  - 150 dòng đầu của `all` mỗi lượt và mọi dòng top 30 (khoá, điểm, hãng, tập khoá thông số động cơ / đầu phát, tần số dòng, lý do);
  - mọi dòng `dropped` kèm luật và lý do;
  - bảng theo từng nhóm `catFor`: hãng và tập khoá thông số của mỗi động cơ / đầu phát;
  - mọi bản ghi động cơ (NCC | động cơ | dòng → n, tổ máy, đầu phát, tần số, công suất, hãng).
- Khoá dòng là `NCC | động cơ | đầu phát | chữ dòng`; dòng bị loại tra bằng khoá bỏ đầu phát. Dòng gốc (đổi điểm / vào / ra `all`) xét trên **toàn bộ `all`**; dòng top không phải dòng gốc là hệ quả.
- Dòng ngoài 150 dòng đầu thì dự đoán điểm bằng bảng của đúng nhóm `catFor` của lượt (nhóm `diem-khop-bang`).
- Nhóm (cột `nhóm`), như lượt 8: `diem-khop` / `diem-khop-bang` (độ đổi = +8 × Δ loại động cơ (≤ 8) + 3 × Δ loại đầu phát (≤ 6) + 60 hãng (+300 nếu HSMT nêu hãng), khớp đúng từng điểm), `ban-ghi-moi`, `ban-ghi-mat`, `ban-ghi-doi` (bản ghi có sẵn đổi tần số / hãng làm dòng vào / ra `all`), `luat-loai`, `het-bi-loai`, `he-qua-truc-tiep`, `he-qua-day-chuyen`, `diem-lech`, `chua`.
- Cột "nguyên văn dòng nguồn" của #1252: thêm dòng nguồn của `altPhase` / `altitude` của chính model đầu phát (từ `suppliers/spec-diff-tsv.mjs` của nhánh, 440 cặp), vì điểm đổi do thông số của model đầu phát chứ không do dòng.

## 3. Phân loại 100 % dòng top 30 đổi

| Nhóm | #1245 | #1263 | #1252 | tích hợp |
|---|---:|---:|---:|---:|
| diem-khop | 25 | | 3.895 | 3.910 |
| diem-khop-bang | 1 | | 15 | 16 |
| ban-ghi-moi | 184 | 36 | | 220 |
| ban-ghi-doi | | 9 | | 8 |
| luat-loai | 17 | | | 17 |
| he-qua-truc-tiep | 917 | 146 | 4.881 | 5.917 |
| he-qua-day-chuyen | 112 | 16 | 58 | 74 |
| diem-lech / chua / het-bi-loai / ban-ghi-mat | 0 | 0 | 0 | 0 |
| **Tổng** | **1.256** | **207** | **8.849** | **10.162** |

Loại dòng: #1245 có 951 đổi hạng, 78 ra, 224 vào, 3 chỉ đổi điểm. #1263 có 133 hạng, 25 ra, 49 vào. #1252 có 5.916 hạng, 738 ra, 738 vào, 1.457 chỉ đổi điểm. Tích hợp có 6.870 hạng, 832 ra, 1.002 vào, 1.458 điểm.

Dòng gốc ở `all` (không chỉ top): #1245 bản ghi mới 1.056, bản ghi đổi tần số 644, luật loại 251, điểm khớp 31; #1263 bản ghi mới 231, bản ghi đổi hãng 14, điểm khớp (bảng) 3; #1252 điểm khớp 27.831 (16.154 + 11.677 bảng); tích hợp 16.163 + 11.684 điểm khớp, 1.287 bản ghi mới, 658 bản ghi đổi, 251 luật loại. Mọi nhóm: 0 lệch, 0 chưa.

## 4. Từng PR

### 4.1 #1245 lượt 2 (1.256 dòng, 109 lượt / 98 gói)

- **Bản ghi** (so mọi bản ghi động cơ gốc ↔ cây): **+71** (astra-fuan 44, kubota-japan 27), 0 mất. **Đổi chỉ tần số 150**: powerpack 126 (trống → 50), lees-power 19 (→ 60) + 1 (→ 50), westinpower 3 (→ 50), aosif 1 (→ 50). Khớp thân PR (spec-diff: +71, 150 đổi `freq`).
- **Kiểm riêng: 3 máy kubota 60 Hz của lượt 8 đã hết.**
  - Dòng top 30 có tần số dòng (`u.freq` thật, từ chẩn đoán) khác tần số HSMT: **0** ở mọi lượt (gốc cũng 0).
  - Mọi bản ghi kubota 60 Hz (11: J107, J110, J114, J119, J313, J318, SQ-1140, SQ-1200, GL-7000, GL-11000, KJ-S150VX) **không vào `all` của bất kỳ lượt HSMT 50 Hz nào** (bị lọc trước ở `candidates`: `hints.freq && u.freq && u.freq !== hints.freq`).
  - Chúng chỉ còn ở 6 lượt **HSMT không ghi tần số**: 12 dòng top (J313 6, SQ-1140 5, J114 1: IB2500198459#0, IB2500280002#0, IB2500390999#0, IB2500419471#0, IB2500500319#1, IB2500571943#0). Đúng luật hiện hành.
- **Bản ghi mới vào top 30: 184 dòng, 81 lượt, 16 bản ghi.** Máy đối chiếu từng bản ghi với dòng nguồn của chính tờ (dòng MODEL, Frequency, Standby / Prime Output, dòng "Model" động cơ): **16 / 16 khớp** công suất, mã động cơ và tần số.

| NCC n | Tổ máy → động cơ | Tần số | Dòng top | Dòng nguồn (rút gọn) |
|---|---|---|---:|---|
| kubota-japan n108 | KJ-S130VX → V2203 | 50 | 29 | `\| Frequency \| Hz \| 50`, `13.8 (13.8)`, `12.5 (12.5)`, `\| Model \| - \| V2203` |
| kubota-japan n115 | J116 → V1305 (mới, hãng Kubota tên trang) | 50 | 22 | `\| Frequency \| Hz \| 50`, `17.6 (17.6)`, `16.0 (16.0)`, `V1305` |
| kubota-japan n116 | J310 → D722 | 50 | 21 | `11.0 (8.8)`, `10.0 (8.0)` |
| kubota-japan n101 | SQ-1120 → D1703 | 50 | 19 | `11.8 (11.8)`, `11.2 (11.2)` |
| kubota-japan n114 | J112 → D1005 (mới) | 50 | 18 | `13.2 (13.2)`, `12.0 (12.0)` |
| kubota-japan n103 | SQ-3140 → D1703 | 50 | 17 | `15.4 (12.3)`, `14.0 (11.2)` |
| kubota-japan n117 | J315 → D1005 (mới) | 50 | 13 | `16.5 (13.2)`, `15.0 (12.0)` |
| kubota-japan n105 | SQ-3300 → V3300 | 50 | 8 | `33.0 (26.4)`, `30.0 (24.0)` |
| kubota-japan n125 | **J324 → V1305 (mới)** | **trống** | 7 | `\| Frequency \| Hz \| 60` ↔ tên trang "J324 \| J Series \| 50Hz \| …" |
| kubota-japan n104 | SQ-3200 → V2203 | 50 | 7 | `22.0 (17.6)`, `20.0 (16.0)` |
| kubota-japan n123 | J313 → D722 | 60 | 6 | `13.7 (11.0)`, `12.5 (10.0)`, `\| Frequency \| Hz \| 60` |
| kubota-japan n126 | SQ-1140 → D1703 | 60 | 5 | `14.5 (14.5)`, `13.6 (13.6)`, Hz 60 |
| kubota-japan n107 | GL-9000 → D722 | 50 | 5 | `8.8 (8.8)`, `8.0 (8.0)` |
| kubota-japan n102 | SQ-1150 → V2203 | 50 | 5 | `16.0 (16.0)`, `15.0 (15.0)` |
| kubota-japan n121 | J114 → D1005 (mới) | 60 | 1 | `15.4 (15.4)`, `14.0 (14.0)`, Hz 60 |
| astra-fuan n122 | AS44YC → YC4D60-D21 | 50 | 1 | `\| Model \| AS44YC`, `\| Model \| YC4D60-D21`, Frequency 50Hz |

  - Ba khoá mới Z482 / D1005 / V1305 mang hãng Kubota ("tên trang"); Z482 không vào top 30 lượt nào.
- **J324 (n125): tần số để trống, vào top 30 ở 6 lượt HSMT 50 Hz** (IB2400482562#0, IB2400489270#0, IB2400494037#0, IB2400561834#0, IB2500512614#0, IB2500514971#0; điểm 53–89) và 1 lượt không ghi tần số. Dòng nguồn: `| MODEL | Unit | J324`, `| Frequency | Hz | 60`, `| Standby Output | kVA (kW) | 25.8 (20.6)`, `| Prime Output | kVA (kW) | 23.5 (18.8)`, `| Model | - | V1305`; tên trang ghi "50Hz". Bộ đọc để trống đúng như thân PR nói, nên luật tần số không chặn (điểm cần quyết 3).
- **Dòng rời `all` / top vì tần số của chính dòng:**
  - Chỉ **lees-power 19 bản ghi 60 Hz** (YD380D, YD385D, YD480D, YND485D, YND490D, Y495D, Y4100D, Y4105D, Y4102ZLD, Y4105ZLD, YD4EZLD, Y4110ZLD): rời `all` ở 241 lượt HSMT 50 Hz, **644 dòng-lượt**, vị trí cao nhất ở gốc là 47, **0 dòng ở top 30 gốc**. Ví dụ dòng nguồn n1107 (LSY13S3-6): `| Rated speed | rpm | 1800` (luật 1800 → 60). Cùng lúc 266 dòng-lượt `dropped` của chúng biến mất (bị lọc trước thay vì bị loại sau).
  - powerpack / westinpower / aosif / lees n1093: tần số mới là 50, các gói đều 50 Hz hoặc không ghi, nên **0 dòng đổi**.
- **Luật `freq` thứ hai (mã chỉ có dòng một tần số, `freqVerdict`):** dòng-lượt bị loại `freq` gốc 11.079 ↔ cây 11.079, **0 dòng bật, 0 dòng tắt, ở mọi khoá**. Ghi chú "cần xác nhận tần số" trên dòng top: 151 ↔ 151.
  - Lý do: nhánh loại `only50` chỉ áp ở gói **60 Hz**, mà bidhist hiện có **0 lượt 60 Hz**. Ở gói 50 Hz, dòng có `u.freq` = 50 ra khỏi `freqVerdict` ngay, dòng trống chỉ có nhánh "cần xác nhận" (không đổi điểm).
  - Vậy tác dụng ở 130 khoá chỉ đổi tần số (powerpack Baudouin / FPT, lees Yangdong) với gói 60 Hz **chưa đo được bằng bidhist này** (điểm cần quyết 4).
- **Thông số động cơ của bản ghi mới (như lượt 8, nay thân PR đã nêu):**
  - **D722**: `bore` + `disp` từ kubota n113 (`| Bore x Stroke | mm | 67.0 x 68.0`, `| Displacement | L | 0.719`). Mọi dòng D722 NCC khác **+16**, khớp đúng 31 dòng `all`; ở top 30: **26 dòng elitech-power** (25 diem-khop + 1 bảng; ví dụ dòng nguồn `| Power (kVA) | 8 ¦ | Engine Model | D722 ¦ | Frequency (Hz) | 50Hz , 60Hz`). 3 dòng elitech-power D722 bị loại `disp` (0,719 L < 1,532 / 1,498 L) ở IB2200016981#0, IB2200086314#0, IB2300178837#0.
  - **YC6MK350LD20**: astra n115 thêm phiếu `| Displacement | 10.34L` nên số đông chốt "10.338 × 9, 10.33 × 2": 248 dòng-lượt `all` bị loại; **top 30: 14 dòng ra** (wintpower 6, huali-shandong 6, fdk-energy 2) ở 6 lượt: `disp` (< 11,051 L) IB2300042675#0, IB2400298819#0, IB2500569560#0; `maxDisp` (> 9,5 / 6,8 / 8 L) IB2300191244#0, IB2300215868#0, IB2400481114#0. Giống lượt 8.
  - Các khoá astra khác (YC6B205L-D20 bore "108*132", YC4D90Z-D21 "102*118"…): **0 dòng đổi điểm, 0 dòng bị loại**; phiếu lệch không lật số đông, đúng thân PR.
- `dropped`: 564 lượt đổi, +909 dòng-lượt: bản ghi mới bị loại (astra `band` 444, `disp` 80, `cyl` 45, `compr` 36…; kubota `disp` 48, `band` 38, `prime` 32), YC6MK350LD20 +251 (có sẵn), lees 60 Hz −266.
- Hệ quả: 917 trực tiếp + 112 dây chuyền. Soát "hết bị loại": **0**.
- **Kết luận:** cơ chế đúng, 0 chưa giải thích; điểm 2 của lượt 8 (kubota 60 Hz) đã xử lý xong. Cần Khoa quyết J324 (điểm 3).

### 4.2 #1252 (8.849 dòng, 750 lượt / 640 gói)

- **Bản ghi:** 0 thêm / mất / đổi (tần số, công suất, hãng, đầu phát giữ nguyên).
- **Điểm:** mọi dòng đổi điểm ở `all` (27.831 dòng-lượt: 16.154 trong chẩn đoán, 11.677 tính bằng bảng) đều **+3**, khớp đúng; **0 lệch**.
  - +`altPhase`: 27.801 dòng-lượt; số loại đầu phát 4 → 5 (19.005), 5 → 6 (6.938), 3 → 4 (1.066), 2 → 3 (773), 0 → 1 (19).
  - +`altPhase` +`altitude`: 30 dòng-lượt, đều HLF400 của huali-shandong, 5 → 7 loại, trần 6 nên +3 (không phải +6).
  - Không khoá đầu phát nào khác, không khoá động cơ nào đổi.
- **Ở top 30:** 3.910 dòng gốc (3.895 + 15 bảng), 90 model đầu phát. Lan rộng vì `modelFacts` theo **model** đầu phát dùng chung mọi NCC (dòng gốc ở top theo NCC: fdk-energy 2.058, uleengen 666, kaihua-genset 550, jet-power 96, huali-shandong 84, rcg-power 76…).
- **Nguồn:** 105 model đầu phát có `altPhase` / `altitude` mới (spec-diff-tsv của nhánh: 438 cặp `altPhase` + 2 `altitude`, đều "thêm"); 90 / 90 model đổi ở top tìm được dòng nguồn (ví dụ fdk-energy n1001 S0L2-M1: `| Number of phase | 3`; HLF400 huali n2008 dưới "Alternator"). TSV ghi dòng nguồn từng dòng.
- **Xác nhận "ngoài +3 không dòng nào đổi":** `dropped` 0 lượt đổi, `rowflag` 0 lượt đổi, 0 dòng vào / ra `all` vì lý do khác. Vậy `breaker`, `battery`, `standards`, `ambient`, `overload`, `altType` (phạm vi tổ máy / nằm trên bản ghi động cơ) **không vào `modelFacts`**, đúng thân PR.
- Hệ quả: 4.881 trực tiếp + 58 dây chuyền. Soát "hết bị loại": 0.
- **Kết luận: merge được.** Lưu ý quy mô (8.849 dòng top / 750 lượt) để chấp nhận (điểm cần quyết 5).

### 4.3 #1263 (207 dòng, 30 lượt / 27 gói)

- **Bản ghi:** +27 (cgm-italia n101), 0 mất. **Đổi hãng 4 bản ghi green-power**: KDI2504TCR ×2 và KDI1903TCR → Kohler, KSD1403TCA → Rehlko. Khớp thân PR (2 khoá mới N67TE1PV, N67TE3PV).
- **36 dòng cgm-italia mới vào top 30** (16 bản ghi, 23 lượt), đều dưới khoá thật:

| Tổ máy | Khoá | Hãng | Dòng top (lượt: hạng (điểm)) |
|---|---|---|---|
| v200F | N67TEVP0500 | FPT | IB2500017038#0: 14 (91); IB2500271735#0: 13 (91); IB2500553750#0: 8 (91); IB2600075436#1: 14 (91); IB2600112737#1: 14 (91); IB2600327799#1: 14 (91) |
| e200F | N67TE3PV (mới) | FPT | 6 lượt như v200F, hạng 13–19 (75) |
| e25KH | KDI2504M | Kohler | IB2400482562#0: 12 (82); IB2400561834#0: 24 (66); IB2500001551#0: 5 (91); IB2600027651#0: 24 (66); IB2600350338#0: 24 (66) |
| v150F | N67TEVP0600 | FPT | IB2300230061#0: 4 (91); IB2400362865#0: 10 (80); IB2500073242#0: 15 (71); IB2600046158#0: 19 (91) |
| 150F | N67TM4 | FPT | IB2300230061#0: 6 (75); IB2400362865#0: 16 (64) |
| e150F | N67TE1PV (mới) | FPT | IB2300230061#0: 7 (75); IB2400362865#0: 17 (64) |
| 100F | N45TM2A | FPT | IB2600075436#0: 19 (83); IB2600112737#0: 19 (83) |
| 130F | N67SM1 | FPT | IB2500073242#0: 13 (79) |
| 170F | N67TM4 | FPT | IB2200004914#0: 21 (69) |
| 200F | N67TM7 | FPT | IB2500553750#0: 14 (75) |
| 80F | N45SM3 | FPT | IB2400493077#0: 12 (75) |
| 400F / e400F | CURSOR13TE3A / CURSOR13TE2F | FPT | IB2500257276#0: 25 / 24 (91) |
| 450F | CURSOR13TE6W | FPT | IB2500459891#0: 12 (73) |
| 500F | CURSOR13TE7W | FPT | IB2400453053#0: 28 (75) |
| v45KH | KDI2504TCR | Kohler | IB2400529458#0: 8 (78) |

  - Dòng nguồn ví dụ (TSV có đủ): `| 200F | | 200 | 160 | 220 | 176 | FPT NEF N67TM7 | M | 0 | 6 | 235.9/176 | 32 | 250 | B200 | …`; `| e25KH | … | KOHLER KDI 2504M | …`.
- **Điểm +60 hãng:** mọi dòng cgm mới có trong chẩn đoán (120 dòng-lượt, gồm 36 dòng top) được tách đủ: 60 × [có hãng] + 8 × min(loại động cơ, 8) + 15 (`confidence` medium của cgm-italia) − round(100 × max(0, công suất / cỡ − 1)) + thưởng trong `why`. **120 / 120 khớp đúng.** Hãng ở top: FPT 30 dòng, Kohler 6. P158LE (410DS, không hãng) không vào top.
- **Đối chiếu 28 dòng-lượt rời top 30 ở lượt 8 mục 4.1** (cây #1263, bidhist hiện tại):

| Tổ máy | Lượt 8 | Nay ở top | Không trở lại: lý do (đo) |
|---|---|---|---|
| v20R (KSD1403TCA, Rehlko) | 11 | **0** | IB2500447006#0 không còn trong bidhist. 10 lượt còn lại là gói **G7 / G7EU / G20** (gk `g7` 4, `g7eu` 5, `g20` 1): khoá KSD1403TCA **không có trong danh mục nhóm nào** (bảng nhóm `catFor`: chỉ có ở nhóm "all" đồng bộ) vì hãng Rehlko chưa có trong `ENGINE_COUNTRY` (Kohler: "US"). Dòng không vào `all`, cũng không vào `dropped`. Nguồn: `\| v20R \| \| 20 \| 16 \| 22 \| 17.6 \| REHLKO KSD 1403TCA \| E \| 5 \| 3 \| …` |
| 200F (N67TM7) | 6 | 1 (IB2500553750#0) | 5 lượt: dòng ở `all` (điểm 75, hơn dòng cuối top 62) nhưng **trần 4 dòng / NCC**: cgm-italia đã có 4 dòng trên nó (6M16G2D0/S, 6M16G4D0/S, v200F N67TEVP0500 91, e200F N67TE3PV 75). Top của các lượt này chỉ dài 20–21 |
| 150F (N67TM4) | 3 | 2 | IB2600046158#0: điểm 75, trần 4 dòng / NCC (4M12G4D3/5, 6M11G4D0/S, v150F 91, 6BTAA59G7) |
| e25KH (KDI2504M) | 2 | 1 (+4 lượt mới) | IB2500512614#0: điểm 77, trần 4 dòng / NCC (4M06G4D0/S, X25G2, R24MSFS0131A01, 4M06G6D0/S) |
| 600F (CURSOR16TE1W) | 2 | 0 | **Bị loại theo thông số NCC khác cùng khoá**: IB2400503492#0 `disp` (15,9 L < 19,6 L), IB2500626302#0 `maxDisp` (15,9 L > 13 L). FPT Cursor 16 là 15,9 L, luật đúng |
| 130F, 170F, 450F, 500F | 1 mỗi mã | 1 mỗi mã | trở lại (IB2500073242#0: 13; IB2200004914#0: 21; IB2500459891#0: 12; IB2400453053#0: 28) |

  - Tổng: 27 dòng-lượt còn đo được, **8 trở lại**, 19 không (Rehlko 10, trần NCC 7, luật dung tích 2).
- **green-power đổi hãng (ảnh hưởng khoá của NCC khác):**
  - KDI2504TCR, KDI1903TCR → Kohler (hãng Mỹ): khoá vào danh mục gói G7 / G7EU, nên **9 dòng green-power vào top 30 ở 8 lượt** (IB2400060910#0, IB2400146806#0, IB2400275648#0, IB2400529458#0, IB2500472394#0, IB2500512614#0, IB2500512614#1, IB2500598824#2; hạng 7–30, điểm 55–91, đã gồm +60). `all` +14 dòng-lượt; thêm 11 dòng-lượt bị loại ở các gói đó (`prime`, `cyl`, `band`, `fuel75`). Dòng nguồn green-power n117: `| | GP44 A/K-SV | O | 40 | 44 | KDI 2504 TCR | E | 4 | 8,5 | STAGE V | …` (không ghi hãng; hãng đến từ ô cgm-italia).
  - KSD1403TCA → Rehlko: **+60** ở 2 dòng-lượt `all` (gói đồng bộ, 31 → 91), KDI2504TCR +60 ở 1 (−2 → 58); khớp đúng; không vào top.
- `dropped`: 68 lượt đổi, +102 dòng-lượt: bản ghi cgm mới bị loại (`prime` 38, `band` 13, `disp` 12, `maxDisp` 10, `cyl` 6…) và green-power 11 như trên.
- Hệ quả: 146 trực tiếp + 16 dây chuyền (25 dòng ra đều là hệ quả). Soát "hết bị loại": 0.
- **Kết luận:** cơ chế đúng, 0 chưa giải thích. Cần Khoa quyết Rehlko (điểm 1) và hãng lan sang green-power (điểm 2).

## 5. Cây tích hợp (23d25033) so `main`: 10.162 dòng top, 828 lượt / 705 gói

Quy về bước đo riêng (theo `lượt@dòng`, cột cuối của TSV):

| Quy về | Dòng |
|---|---:|
| chỉ #1252, khớp đúng hạng / điểm | 8.736 |
| chỉ #1245, khớp đúng | 1.114 |
| chỉ #1263, khớp đúng | 162 |
| hai PR cùng đổi dòng, khớp một / cả hai | 77 + 2 (#1245 + #1252), 2 + 3 (#1245 + #1263) |
| đo riêng có đổi, khác hạng khi gộp (dòng của PR khác cùng lượt) | 30 (#1245 + #1263), 24 (#1245 + #1252), 9 (#1263), 2 (#1245) |
| không đổi ở bước riêng nào, nhưng lượt có đổi ở #1245 và #1252 | 1 |
| **chỉ đổi khi gộp (lượt không đổi ở bước riêng nào)** | **0** |

- 13 dòng đổi ở bước riêng mà không đổi ở tích hợp (#1252 10, #1245 2, #1263 1): bị đẩy qua lại do PR khác cùng lượt.
- Nhóm cơ chế của tích hợp bằng tổng ba bước riêng: bản ghi mới 1.287 (= 1.056 + 231), bản ghi đổi 658 (= 644 + 14), luật loại 251; điểm +3 / +16 / +60 như đo riêng, 0 lệch.
- 0 chưa giải thích, 0 hết bị loại thật.

## 6. Các điểm cần Khoa quyết

1. **#1263, Rehlko:** v20R (REHLKO KSD 1403TCA) mất cả 10 lượt top 30 của lượt 8 vì "Rehlko" chưa có trong bảng nước hãng, nên khoá KSD1403TCA bị lọc khỏi mọi gói G7 / G7EU / G20. Lựa chọn: (a) gộp Rehlko vào Kohler (thân PR, chờ Khoa 1); (b) thêm Rehlko: "US" vào `ENGINE_COUNTRY`; (c) chấp nhận.
2. **#1263, hãng lan sang NCC khác cùng khoá:** green-power KDI2504TCR / KDI1903TCR (nguồn không ghi hãng) nay Kohler nhờ ô cgm-italia, nên **vào top 30 ở 8 lượt gói G7 / G7EU (9 dòng)**; KSD1403TCA nay Rehlko. Chấp nhận hãng theo khoá như hiện hành?
3. **#1245, J324 (kubota-japan n125):** tên trang "50Hz", dòng bảng `| Frequency | Hz | 60`; bộ đọc để trống, nên máy vào top 30 ở **6 lượt HSMT 50 Hz** (7 dòng tính cả 1 lượt không ghi). Khoa xác nhận tần số (60 theo dòng bảng thì máy ra khỏi các gói 50 Hz).
4. **#1245, luật `freq` thứ hai ở gói 60 Hz chưa đo được:** bidhist hiện có 0 lượt HSMT 60 Hz. 150 bản ghi mới có tần số (powerpack 126 × 50 Hz…) sẽ đổi kết quả `only50` / `row` ở gói 60 Hz khi có gói như vậy. Merge không chờ, hay dựng gói 60 Hz thử?
5. **#1252, quy mô:** +3 `altPhase` đổi 8.849 dòng top / 750 lượt (đều đúng công thức). `altPhase` (số pha đầu phát) gần trùng `phase` của tổ máy; chấp nhận tính thêm một loại thông số đầu phát?
6. **Xung đột #1245 ↔ #1252 ở `verticalSheet`** (mục 1): PR merge sau gộp tay theo cách đã đo (hợp cả hai).

## 7. Việc đề nghị điều phối

1. Merge #1252 (độc lập, chỉ +3; 0 chưa giải thích), nếu Khoa chấp nhận điểm 5.
2. #1245: hỏi Khoa điểm 3 (J324), 4; rồi merge (sau #1252 phải gộp tay `verticalSheet`).
3. #1263: hỏi Khoa điểm 1, 2; nếu chọn gộp Rehlko → Kohler hoặc thêm nước thì đo lại 10 lượt v20R.
4. Ngoài phạm vi, ghi lại: 7 dòng-lượt cgm-italia (200F 5, 150F 1, e25KH 1) không vào top chỉ vì trần 4 dòng / NCC (dòng cgm-italia khác điểm cao hơn), không phải lỗi dữ liệu.
