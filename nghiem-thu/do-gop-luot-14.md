# Đo gộp lượt 14: #1294 (nhien-lieu-p1-p2), `fuel: "diesel"` mức A + D

Phiên ĐO, 01/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo, tiêu chí, khuôn báo cáo như lượt 12. TSV top 30: `do-gop-luot-14-pr.tsv` (4 dòng đổi); TSV `all`: `do-gop-luot-14-all.tsv` (4.032 dòng đổi).

## Kết luận

**MERGE ĐƯỢC (về số đo)**, 0 chưa giải thích; kỳ vọng "gói diesel / hỗn hợp 0 dòng đổi" ĐẠT. Hai chỗ số đo lệch cách ước của tác giả (nêu ở "Lệch so với kỳ vọng"), không phải lỗi.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **5e5aafa2** lúc bắt đầu |
| Cây đo | `nhien-lieu-p1-p2` đầu **6c5dcdc8** (đúng đầu đã khoá); đã chứa main 5e5aafa2 nên không cần gộp, đo thẳng đầu nhánh. Bản ghi `config-bot.mjs` không đổi (PR chỉ đổi `web/catalog.js`, test, `spec-diff.mjs`, 2 tệp CLAUDE.md) |
| Bản ghi đổi | 1.777 bản ghi `uses` đổi `fuel` "" → "diesel" (A 952, D 825) đúng như tác giả; 0 bản ghi khác đổi, 0 bản ghi khí / xăng / dual đổi (66.700 bản ghi so từng cái) |
| Top 30 | **4 dòng đổi, 2 lượt**: 2 ra, 2 vào, 0 đổi hạng |
| `all` | **4.032 dòng đổi, 12 lượt**: 92 rời `all`, 3.940 đổi hạng (không đổi điểm), 0 vào, 0 đổi điểm |
| Chưa giải thích | **0** (top và `all`) |
| `dropped` | tăng ở 12 lượt, tổng +92 (đúng bằng 92 dòng rời `all`), giảm 0; `rowflag` 0 lượt đổi |
| Lượt lỗi | 0 / 0 (996 lượt, 877 gói, 436 NCC) |

### Theo nhóm gói (nhiên liệu HSMT, theo `hints.fuel` của chính bot)

| Nhóm gói | Lượt | Top 30 đổi | `all` đổi |
|---|---:|---:|---:|
| diesel (nêu rõ 744 + không nêu, mặc định diesel 205) | 949 | **0** | **0** |
| hỗn hợp (nêu nhiều loại, `fuel` rỗng) | 15 | **0** | **0** |
| xăng | 32 | 4 (2 lượt) | 4.032 (12 lượt) |
| khí | 0 | — | — |

Gói diesel / hỗn hợp có dòng đổi: **0** (đạt). Không có gói đòi KHÍ trong bidhist hiện có (0 lượt), nên phần "khí" của kỳ vọng không có gì để đo.

### Trả lời các câu hỏi

- **92 dòng rời `all`** (cả 92 ở gói xăng; mỗi dòng đều là động cơ vừa nhận `fuel: "diesel"` và bị −600 → rơi dưới ngưỡng, vào `dropped`): depco-power 83, supermaly 4 (WP23D25E200), kubota-japan 4 (D722), tecgen-fujian 1 (4B39G11). 12 lượt: IB2200039869#0 (3), IB2200052716#0 (6), IB2200052716#1 (18), IB2200074392#0 (2), IB2300108940#1 (37), IB2300293049#0 (3), IB2300305914#0 (2), IB2300349086#0 (2), IB2400145438#1 (9), IB2400355977#0 (2), IB2400426562#0 (2), IB2600419125#0 (6). 100 % có cột "bản ghi đổi" trong TSV kèm tệp `cn/<NCC>.json` + số nguồn n + nhãn nguyên văn ("Fuel | Diesel", "Fuel | Diesel fuel No.2 (ASTM D975)", "Fuel Grade | …0# light diesel oil…").
- **Soi tay có đúng máy diesel theo nguồn không:** 92 dòng thuộc các mã YD380D / YD385D / YD480D / YSD490D / YND485D (Yangdong), D1505 / D1703 / V2203 / V3300 / D722 (Kubota), S4L2 / S4Q2 (Mitsubishi), 403A15G1/G2, 403D15G, 404A22G(1), 404D22G (Perkins), 4TNV84TGGE / 4TNV88GGE (Yanmar), 4M06G… (Mitsubishi), C490BD / A495BD / NC485BD / Y490D / Y495D (Quanchai / Yituo), 4DW… (FAW), 4B39G1/G2/G11 (Cummins B3.9), WP23D…E200 / WP23D30E201 (Weichai). Nhãn của bảng nguồn ghi diesel cho cả 92; không có mã khí (KTA…-G, NT855-GA, 4B39-NG…) nào trong số này (6 mã khí mức A đã bị `FUEL_A_SKIP` để trống, 0 xuất hiện). Hậu tố "G" trong các mã trên là hậu tố máy phát, nguồn ghi diesel.
- **Top 30 (soi tay đủ 4 dòng):** ra: kubota-japan D722 ở IB2400355977#0 (hạng 29, điểm 77) và IB2400426562#0 (hạng 29, điểm 68), nguồn n107 ghi "Fuel | Diesel fuel No.2 (ASTM D975)", HSMT đòi xăng → đúng. Vào: agestar D905 (đầu phát ASG164A, điểm 148) ở IB2400355977#0 và voltgent 3TNV80FNGGE (điểm 127) ở IB2400426562#0, cả hai hạng 29, là dòng kế tiếp lấp chỗ trống (hệ quả; hai dòng này không đổi điểm so với `all` gốc).
- **Đổi hạng trong `all`:** 3.940 dòng chỉ xê dịch hạng do 92 dòng phía trên rời đi; không dòng nào đổi điểm.

### Lệch so với kỳ vọng (không phải chưa giải thích)

1. Top 30: **2 ra / 2 vào**, tác giả ước 3 ra / 2 vào. Kubota ra 2 dòng (D722), không phải 3; 0 dòng nào khác bị −600 trong top 30.
2. `all` rời **92**, tác giả ước ~93 (depco 86, kubota 6, tecgen 1): đo được depco 83, kubota 4, **supermaly 4**, tecgen 1. Supermaly (+60 bản ghi) tác giả chưa ước, nay đo ra 4 dòng. Volvo Penta (+825 bản ghi mức D): **0 dòng đổi** ở cả top 30 và `all` (không gói xăng nào có dòng Volvo trong phạm vi `all`).

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | 5e5aafa2 | 2.199 | 2.678 MB |
| nhánh PR | 6c5dcdc8 | 2.209 | 2.178 MB |

Bidhist: MỘT bản cho cả hai cây, tải 01/12/2026 08:41:50 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc. Bidhist mới hơn lượt 12, số tuyệt đối không so trực tiếp với lượt 12 / 13.

## Cách phân loại

Nhóm gói lấy từ `hintsOf(...).fuel` + `fuelOfHsmt(...).stated` đúng như bot. Bản ghi đổi: dựng `GenbidCatalog.build` cho hai cây, so từng `uses` của engines / alternators / gensets theo (loại, NCC, động cơ, n, dòng). Dòng top / `all` quy về "bản ghi đổi" khi khoá `NCC|động cơ|dòng` là bản ghi vừa nhận diesel; dòng khác là hệ quả khi lượt có dòng như vậy đổi; còn lại là chưa giải thích (0). Script phân tích ở ngoài repo, không commit.
