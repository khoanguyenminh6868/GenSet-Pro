# Đo gộp lượt 11: #1274 (trung-ma-30-11) sau khi sửa B1

Phiên ĐO, 30/11/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo và tiêu chí như lượt 10 (`do-gop-luot-10.md`). TSV top 30: `do-gop-luot-11-pr.tsv` (82 dòng đổi + 8 dòng chỉ đổi khoá đầu phát); TSV `all`: `do-gop-luot-11-all.tsv` (212 dòng).

## Kết luận

**MERGE ĐƯỢC (về số đo).** Hồi quy B1 của lượt 10 **đã hết**; phần đổi còn lại **đúng bằng kỳ vọng**, 0 chưa giải thích.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **73f41c24** (#1281) lúc bắt đầu |
| Cây đo | `trung-ma-30-11` (ff2c4b2f) **chưa chứa** main mới nhất → gộp `--no-ff` main vào nhánh: **sạch, 0 xung đột**, b99491c7 (đã gồm #1278, #1271, #1279, #1281; #1280 đã nằm trong nhánh). Test `trung-ma-30-11` + `googol-7-o`: 7 / 7 đạt |
| Top 30 | **74 dòng đổi, 3 lượt / 3 gói**: 8 ra, 8 vào, 58 đổi hạng. Thêm 8 dòng energy-gruppi chỉ đổi tên khoá đầu phát (điểm, hạng giữ nguyên) ở 8 lượt khác |
| `all` | **201 dòng rời** (3 lượt, 61 NCC), 0 vào, 0 đổi điểm; + 11 dòng chỉ đổi khoá đầu phát (điểm, hạng giữ nguyên) |
| Chưa giải thích | **0** (top và `all`) |
| `dropped` | đổi ở đúng 3 lượt (685→787, 1157→1252, 858→862); `rowflag` 0 lượt đổi |
| Lượt lỗi / chạy tiếp | 0 / 0 ở cả hai cây; 996 lượt, 877 gói, 436 NCC |

**Trả lời các câu hỏi**
- **B1 đã hết:** 11 / 11 dòng-lượt energy-gruppi của lượt 10 về **đúng điểm và hạng của gốc** (bảng dưới); lượt 10 mất −40 ở cả 11. Khoá đầu phát nay là mã gộp (`ECO403S/4C` → `ECO403S4C`...), tra được đầu phát.
- **Dòng energy-gruppi / endress / jet-power / welland / himoinsa còn đổi không:** energy-gruppi 0 đổi điểm / hạng (chỉ đổi tên khoá); endress, welland, himoinsa **0** dòng; jet-power **2** dòng, đều 1104C-44TAG2 bị luật tỉ số nén loại (IB2300165131#0, IB2300340905#0) — thuộc phần kỳ vọng, không liên quan đầu phát.
- **Kỳ vọng tỉ số nén:** đúng. 1104C-44TAG2 bị loại ở 3 lượt: IB2300165131#0 **102**, IB2300340905#0 **95**, IB2400325367#0 **4** = 201 dòng rời `all` (như lượt 10). Top 30: **8 dòng ra** (3 + 3 + 2) và **8 dòng vào** (3 + 3 + 2). Chênh với lượt 10: top 30 chỉ còn 74 dòng đổi (lượt 10: 118) vì phần hồi quy B1 (44 dòng, 8 lượt khác) đã biến mất. Không khác biệt nào khác so với kỳ vọng.
- **jinlongteng n101 `UCI274C(80KW)`:** **0** dòng đổi (không dòng jinlongteng nào đổi ở `all` hay top).
- **googol:** **0** dòng đổi ở candidates (`all`, top; `dropped` đổi chỉ ở 3 lượt trên).

**Chờ Khoa:** không có câu cần quyết. Đề xuất: merge #1274.

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | 73f41c24 | 3.246 | 2.541 MB |
| main + #1274 | b99491c7 | 3.326 | 2.897 MB |

Bidhist: MỘT bản cho cả hai cây, tải 30/11/2026 20:47:19 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo, không commit). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc. Bidhist mới hơn lượt 10, số tuyệt đối không so trực tiếp.

## 1. Phân loại 100 % dòng đổi

| Nhóm | Top 30 | `all` |
|---|---:|---:|
| luat-loai (tỉ số nén 1104C-44TAG2) | 8 (ra) | 201 (ra) |
| he-qua-truc-tiep (3 lượt trên: đổi hạng 58, vào 8) | 66 | — |
| doi-khoa-dau-phat (chỉ đổi tên khoá, điểm / hạng giữ) | 8 (không tính là dòng đổi) | 11 |
| **chưa giải thích** | **0** | **0** |

Cách phân loại: dòng gốc xét trên toàn bộ `all` (so theo `NCC|động cơ|chữ dòng`); dòng top không phải dòng gốc là hệ quả của lượt có dòng gốc đổi; lượt không có dòng gốc đổi mà top đổi sẽ vào "chưa" (có 0). Script phân tích ngoài repo, không commit.

## 2. B1: 11 dòng-lượt energy-gruppi (điểm gốc → điểm nhánh; hạng trong `all` gốc → nhánh)

| Lượt | Động cơ | Khoá đầu phát gốc → nhánh | Điểm gốc | Điểm nhánh | Lượt 10 | Hạng |
|---|---|---|---:|---:|---:|---|
| IB2200019427#0 | 2806AE18TTAG4 | ECO40VL/4C → ECO40VL4C | 237 | 237 | 197 | 2 → 2 |
| IB2200101576#0 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 99 → 99 |
| IB2400058723#0 | 2806AE18TTAG4 | ECO40VL/4C → ECO40VL4C | 234 | 234 | 194 | 1 → 1 |
| IB2400453053#0 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 1 → 1 |
| IB2500159012#0 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 1 → 1 |
| IB2500257276#0 | 2506AE15TAG1 | ECO402S/4C → ECO402S4C | 256 | 256 | 216 | 1 → 1 |
| IB2500371475#0 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 1 → 1 |
| IB2500448140#0 | 2506AE15TAG1 | ECO402S/4C → ECO402S4C | 259 | 259 | 219 | 556 → 556 |
| IB2500626302#0 | DC16093A | ECO402L/4C → ECO402L4C | 191 | 191 | 151 | 1 → 1 |
| IB2600046158#1 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 1 → 1 |
| IB2600252436#0 | 2506CE15TAG2 | ECO403S/4C → ECO403S4C | 269 | 269 | 229 | 120 → 120 |

Điểm, hạng và vị trí trong top 30 giống gốc ở cả 11 dòng. (Cột "khoá đầu phát" đổi chỉ vì catalog gộp khoá; xem `ALT_OTHER_CELLS` trong `web/catalog.js`.)

## 3. 3 lượt đổi do tỉ số nén

Dòng ra khỏi top 30 (hạng gốc, điểm): IB2300165131#0: sr-genset 2 (527), tecgen-fujian 7 (487), jet-power 9 (487); IB2300340905#0: tecgen-fujian 2 (287), sanq-power 3 (287), jet-power 4 (287); IB2400325367#0: elitech-power 23 (216), rise-power 24 (215). Dòng vào (hạng 27–30 ở IB2300165131#0 và IB2300340905#0; 29–30 ở IB2400325367#0): jet-power 4HTAA43G21 (453), wintpower 1006TG2A (447), uleengen YC4A140LD20 (446); bobig-power CA6DF2D14DYFD10W (213), eastern-lion-fuan 1104DE44TAG2 (213), penlucky YC4A140LD20 (210); elitech-power 4Z32G11 (207), penlucky YC4D120D31 (206). Cơ chế như lượt 10 mục 4.1 D. Chi tiết từng dòng (kèm dòng nguồn) trong TSV.
