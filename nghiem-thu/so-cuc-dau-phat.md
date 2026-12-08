# Số cực / tốc độ tờ đầu phát vào bản chuẩn (so-cuc-dau-phat)

- **Kết luận:** bản chuẩn (`spec_std`) nay có số cực (trường `poles`, đã có trong `spec-fields.json`) cho 257 model đầu phát và tốc độ
  theo tần số (cột mới `rpm` của dòng `ratings`, kèm `rpm_raw` nguyên văn + `rpm_src` tờ) cho 7.627 dòng / 195 model. Chưa nối Gợi ý.
- **PR nháp:** #1371 (nhánh `so-cuc-dau-phat`, đầu d2267a2f). Không merge.
- **Đọc gì:** chỉ chữ tờ ghi. Số cực: nhãn "| Number of poles | 4", "| Pole number | 4", "| Pole极数 | 4"; chữ "- 4 poles", "4-Pole",
  "4 POLE Three Phase". Tốc độ: chỉ cụm GẮN tần số ("50Hz/1500rpm", "Ratings 50 Hz - 1 500 R.P.M.", "50Hz (1500rpm)", "50Hz @ 1500rpm").
  Không suy số cực từ tốc độ hay ngược lại.
- **Số liệu chính** (bản chuẩn dựng tại chỗ, main 72dcbd46 ↔ nhánh, MỌI doc):
  - 9.839 doc; 257 doc đổi, tất cả là đầu phát; 0 doc mất / thêm; 0 trường khác đổi.
  - `poles`: +257 mục, tất cả = 4. Mục `poles` cũ (2 model, bảng NCC) giữ nguyên.
  - `ratings`: 10.836 dòng trước = sau (bỏ `rpm*` ra thì cùng tập dòng). 7.627 dòng thêm `rpm`: 50 Hz → 1500 (3.505), 60 Hz → 1800 (4.122).
  - 10 doc Stamford đổi thứ tự dòng `ratings` (vì khoá sắp xếp có `rpm`); web `ratingsOf` tự sắp lại nên màn không đổi.
  - Nguyên văn: 7.884 / 7.884 giá trị mới có dòng nằm trong tệp `sources/` của chính tờ, số có trong dòng.
- **Đo:** spec-diff 65.312 bản ghi, 0 đổi. verify.mjs 0 lỗi. Test suppliers 2.474 (0 lỗi), spec-norm 207 / 207.
  Top 30 (`do-gop.mjs`, 875 gói / 995 lượt, cùng một bidhist): 0 lượt đổi, giống từng byte. check-all (21 configmatch / 24 lượt): giống từng byte.
  Bản chuẩn BĐK (dumpall) giống từng byte. Trường mới chưa vào điểm → 0 đổi là đúng.
- **Soát #1362 L5:** 51 đầu phát của cấu hình ghép: 42 nay có `poles` trong bản chuẩn; 9 không có doc bản chuẩn (ECP32 2L4 C ×8,
  TAL 042 E ×1: chỉ có ở tờ hãng, không NCC chào) nhưng `speedPolesOf` đọc được 4 cực (và TAL 042 E 1500 / 1800 rpm). Tốc độ 50 Hz
  ghi trên tờ: 34 / 51. Không ghi tốc độ: Mecc Alte ECP28 / ECP32 (15, tờ chỉ ghi "| Pole number | 4"), Stamford S4L1D-F41 (1).
- **Câu cần Khoa quyết:**
  - Q1: duyệt cột `rpm` (+ `rpm_raw`, `rpm_src`) của `alternator.ratings` trong `spec-fields.json` (điều phối giao "thêm trường";
    PHIEN-CON cấm thêm trường khi Khoa chưa duyệt). **Đề xuất: duyệt** (chỉ cột của bảng đã có, chỉ có khi tờ ghi).
  - Q2 (cho PR Gợi ý, đặc tả 3b.2 "tờ không ghi thì không ghép"): tờ ghi số cực mà không ghi tốc độ (Mecc Alte, Stamford tờ riêng:
    16 / 51 cấu hình) có được tính n = 120 f / p bằng `rpm_from_poles` (conversions.js, Gợi ý đã dùng ở `freqChecks`) không?
    **Đề xuất: được** — "không giả định 4 cực" vẫn giữ vì số cực là chữ tờ ghi; tờ không ghi cả hai (Wintpower) thì không ghép.
  - Q3: Shangyan n106 / n107 (tiêu đề "4-Pole", bảng 50Hz (3000rpm)) và n114–n116 ("2-Pole", 50Hz (1500rpm)) tự mâu thuẫn → đang để trống
    cả hai. **Đề xuất: giữ trống**, không chọn bên nào.
- **Chi tiết:** phần sau; bảng theo tờ `so-cuc-dau-phat-to.tsv` (194 tờ), theo doc `so-cuc-dau-phat.tsv` (257 doc).

---

## 1. Dò mọi tờ đầu phát
Phạm vi: mọi tờ cho dòng định mức đầu phát (`sourceRatings` → `rt.alt`, 194 tệp `sources/`, 9 NCC / hãng), vì bản chuẩn và cấu hình ghép
chỉ đọc định mức đầu phát từ đó. `datasheets/*.json` là danh sách tờ đã tải; chữ tờ nằm ở `sources/<id>/<n>.md` (đã dò).

| Hãng (số tờ) | Số cực nguyên văn | Tốc độ nguyên văn | Đọc được |
|---|---|---|---|
| Stamford tờ riêng (84) + bản chép gfe-power (4) | "\| Number of Poles \| 4" (56 tờ); 32 tờ cũ không ghi | không (chỉ "Rated Speed" ở đường cong ngắn mạch) | 4 cực (56) |
| Stamford Ratings Book n2001 | "4 POLE Three Phase", "2 POLE 3 Phase", "6 POLE Three Phase" theo bảng | "Star 400V 50Hz/1500rpm" theo bảng | theo bảng của dòng |
| Leroy-Somer (23) + gfe-power n1025 | "Low Voltage Alternator(s) - 4 pole(s)", "LSA 43.2 - 4 Pole" | "Ratings 50 Hz - 1 500 R.P.M." (có ca ô tách "\| Ratings \| 50 \| Hz - …") | 4 cực; tốc độ 22 / 23 (LSA 53 / 54 n6003: "4 POLES - 1 500 R.P.M." không ghi Hz → không) |
| Linz (33) | "… alternator with AVR - 4 poles" (có ca cắt dòng "\| - \| 4" + "poles") | "\| Frequency \| 50Hz - 1500rpm \| 60Hz - 1800rpm" | 4 cực, 1500 / 1800 |
| Kwise (8) | "\| Number of poles \| 4" | "\| 50Hz/1500RPM \| Standard Winding" | 4 cực, 1500 / 1800 |
| Firstall (6) | "\| Pole极数 \| 4" | "Datasheet for 4 poles -50Hz @ 1500rpm/ 60Hz @ 1800rpm" (cả tờ) | 4 cực, 1500 / 1800 |
| Mecc Alte (10) | "\| Pole number \| 4" | không | 4 cực |
| Shangyan (10) | tiêu đề "GR225 4-Pole Three Phase Alternator" | "\| Model \| Frequency \| 50Hz(1500rpm) \| 60Hz(1800rpm)" | 5 tờ khớp; 5 tờ TỰ LỆCH → trống |
| Wintpower (14) | không | không | trống |

## 2. Cách gán (theo đúng dòng / cuộn dây)
- `ratings.mjs` thêm hàm thuần `hzSpeeds`, `sheetPoles`, `rowPoles`; `spec-standard.mjs` thêm `speedPolesOf(rows, textOf)` và gọi trong
  `addRatings`. KHÔNG sửa `sourceRatings`, `altSheetAttrs`, `config-bot.mjs`, `composeConfigs`, xếp hạng.
- Tốc độ của một dòng: cụm tần số + tốc độ trong `lines` của chính dòng, đúng tần số của dòng, một số. Dòng không mang cụm nào: cả tờ
  ghi đúng một tốc độ cho tần số đó (Firstall). Ratings Book ghi 50Hz/1000, /1500, /3000 ở các bảng khác nhau → chỉ theo `lines`.
- Nhiều cuộn dây / nhiều cấu hình: mỗi dòng Ratings Book mang dòng "Star …V …Hz/…rpm" của chính bảng (cuộn dây của bảng), nên gán đúng.
  Một pha / ba pha: tốc độ không theo pha; tờ Shangyan một pha tự lệch → trống.
- Số cực: mục bảng Ratings Book của dòng; không thì cả tờ ghi đúng MỘT số (Ratings Book ghi 2 / 4 / 6 → không ghi cấp tờ).
- Kiểm n = 120 f / p (`rpm_from_poles`, chỉ kiểm, không sinh số): lệch thì bỏ tốc độ lẫn số cực của tờ (số cực của bảng: của dòng).
- Dòng giống nhau từ hai tờ (Stamford tờ riêng không ghi tốc độ + Ratings Book có): Bag gộp theo giá trị, nên tốc độ gộp theo dòng ĐÃ gộp
  (tờ ghi cùng một số → ghi số đó; tờ không ghi không cản; hai số khác → trống). Không thì 10 doc bị tách đôi dòng (đã thấy và sửa).
- 30 doc Stamford có một phần dòng có `rpm`: dòng tờ riêng không có (tờ không ghi), dòng Ratings Book có.

## 3. Ca để trống
- Shangyan n106 / n107 (GR180-2H/J/K): tiêu đề "4-Pole …", bảng "50Hz (3000rpm) | 60Hz (3600rpm)" (2 cực). n114 / n115 (GR160A–D),
  n116 (GR180E–K): tiêu đề "2-Pole …", bảng "50Hz (1500rpm)" (4 cực). 120 dòng, không model nào có doc bản chuẩn (không NCC chào).
- Leroy-Somer n6003 (LSA 53.2 / 54.2): "4 POLES - 1 500 R.P.M." dưới "RECONNECTIONS 50 Hz", không cùng cụm với tần số → không tốc độ.
- Wintpower 14 tờ, Stamford 32 tờ cũ: không ghi.

## 4. Đo
- Bản chuẩn: `dump.mjs` (standardOf mọi NCC) ở main và nhánh, `cmp.mjs` so từng trường từng doc (mục 0).
- spec-diff `git:origin/main ↔ .`: 65.312 → 65.312, 0 đổi, đảo vai 0 → 0.
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <repo> <main>/suppliers/cn <out> --bidhist <tệp chung>` ở main (worktree
  72dcbd46, `--save-bidhist`, bidhist 1.623 doc lưu ngoài repo) và nhánh; `so-top30.mjs`: 995 lượt, thiếu 0, top đổi 0, trường đổi 0,
  giống từng byte.
- check-all: `fetchcm.mjs` (21 configmatch), `dumpall.mjs` main ↔ nhánh (256 doc BĐK, giống từng byte), `check-all.mjs` hai repo:
  `.tsv` (81 dòng), `.json`, log (24 lượt) giống từng byte.
- Sau merge phải đăng lại bản chuẩn (dấu `readers` đổi vì `spec-standard.mjs` / `ratings.mjs` đổi).
