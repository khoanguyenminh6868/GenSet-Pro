# Đo gộp lượt 19: PR #1313 (gan-theo-vi-tri-cot, đầu 8b55919b), gốc = merge-base 16e7dff5

Phiên ĐO, 02/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, ô nguồn `suppliers/cn`. Cách đo như lượt 17 / 18 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng `suppliers/cn` của từng cây, chung MỘT tệp bidhist tải 02/12/2026 05:10 UTC: 1.623 doc, 877 gói, 996 lượt, 436 NCC; `GENBID_STD_ENGINE` không đặt). TSV: `do-gop-luot-19-pr.tsv` (top 30, rỗng), `do-gop-luot-19-all.tsv` (352 dòng ra / vào của `all`).

## Kết luận

**MERGE ĐƯỢC về số đo** (tiêu chí: 0 chưa giải thích, 0 dòng ra / vào SAI so với số nguồn): 0 chưa giải thích, 0 lượt lỗi, 0 dòng ra / vào mà số mới sai nguồn. Điều cần Khoa biết: **21 dòng-lượt ra `all` mà số cũ của chúng ĐÚNG nguồn** (mất do luật "ô 50/60 Hz xen kẽ không đoán cột", K2: yongcai QC380D, genlitec DE2V920 / DE2V1000, xinhengxin 192F). Đây là hệ quả đã chấp nhận ở soát #1313 ("trước đúng nay mất"), không phải số sai.

| | Kết quả |
|---|---|
| Gốc / nhánh | `16e7dff5` (merge-base của `origin/main` 1e248922 và PR) / `8b55919b` (khoá SHA), cây nhánh KHÔNG gộp main |
| **Top 30** | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 chỉ đổi hạng) |
| `all` | **152 lượt** đổi: 211 ra, 141 vào, **0 đổi điểm**, 12.893 chỉ đổi hạng |
| Trong 211 ra / 141 vào | **141 cặp ra-vào = chỉ đổi khoá đầu phát** (dòng không rời `all`); **70 ra thuần, 0 vào thuần** |
| `dropped` | đổi ở 13 lượt, đều giảm (31 dòng mất khỏi `dropped`, 0 thêm); `rowflag` 0 lượt đổi |
| `modelFacts` | so MỌI khoá (4.156 ở cả hai cây): **0 khoá đổi** |
| Danh mục | 60 khoá động cơ + 11 khoá đầu phát đổi; 3 khoá động cơ mất (6.299 → 6.296) |
| Chưa giải thích | **0** (top 30 và `all`) |

Vì sao top 30 không đổi: dòng ra thuần có hạng gốc ≥ 69 (nhỏ nhất 69), cặp đổi khoá đầu phát ≥ 70; không dòng nào ở hạng ≤ 30 bị chạm. Vì sao 0 đổi điểm: điểm `candidates` chỉ đổi qua `modelFacts` (8 × số loại fact) mà `modelFacts` không đổi khoá nào (nó không lấy thông số bảng nhiều model).

## Câu cần Khoa quyết

Không có câu mới chặn merge. Giữ nguyên (Q-a) của soát #1313: changchai n2003 4G33 giữ ngoại lệ `CHANGCHAI_COT` — đề xuất giữ (số 4 xi lanh, 95 × 115, 3,26 L đúng nguồn). Nêu để Khoa biết: PR có chủ ý bỏ số khi ô 50/60 Hz xen kẽ; hệ quả đo được là 21 dòng-lượt mất mà số cũ đúng (mục 2); đề xuất chấp nhận (không đoán cột).

## 1. 141 cặp "đổi khoá đầu phát" (changchai): đúng nguồn 141 / 141

Bảng dọc n2003 (và n2001): `柴油机型号 | 4G33 | 4G33TC | 4G33TCl | 4G33V16 | 4H11 | 4H11V16` ↔ `发电机 | 电机型号 | DAC184G | DAC184J | DAC224D | DAC224E | DAC224F | DAC274C`. Nhánh gán đúng từng cột; main lệch một cột do ô nhãn thừa. Cơ chế: **trực tiếp** (bản ghi đổi ở #1313).

| Động cơ | đầu phát gốc → nhánh | số dòng-lượt | ô nguồn |
|---|---|---:|---|
| 4G33 | (không) → DAC184G | 35 | cột 1 |
| 4G33TC | DAC184G → DAC184J | 15 | cột 2 |
| 4G33TCl | DAC184J → DAC224D | 28 | cột 3 |
| 4G33V16 | DAC224D → DAC224E | 13 | cột 4 |
| 4H11 | DAC224E → DAC224F | 4 | cột 5 |
| 4H11V16 | DAC224F → DAC274C | 46 | cột 6 |

Điểm của các dòng này không đổi (0 đổi điểm). Khớp "changchai n2003 30–110 kVA đầu phát DAC* về đúng cột" của phiên soát.

## 2. 70 dòng ra `all` thuần (0 vào): công suất của bản ghi → null, MỌI dòng đối chiếu ô nguồn

Cơ chế **trực tiếp**: bản ghi nguồn đổi ở #1313 (`power` → `null`, hoặc khoá mất), dòng không còn là ứng viên (không thuộc `dropped`; chạy lại `candidates` ở nhánh: 0 / 70 nằm trong `dropped`, 0 / 70 còn ở gốc trong `dropped`). So với `soat-1313.tsv`: khớp từng NCC / model.

| NCC · n | model | dòng-lượt | số cũ → nay | ô nguồn | đánh giá |
|---|---|---:|---|---|---|
| bison n113 | HP186FAE | 4 | rated 5 → null | `Rated output(KW) \| 4.5 \| 5 \| 5 \| 5.5 \| 8`, `Frequency \| 50\|60\|50\|60\|50` | số cũ là ô 60 Hz (50 Hz = 4,5): ra ĐÚNG |
| bison n113 | HP188FAE | 4 | 5,5 → null | cùng bảng | số cũ là ô 60 Hz: ra đúng |
| bison n113 | 1100F | 4 | 5,5 → null | cùng bảng | 1100F thật 8 kW (một ô 50 Hz); số cũ của model khác: ra đúng |
| bison n1002 | B5186F(E) | 4 | khoá mất | bản ghi ghép động cơ ↔ tổ máy khác khối | ra đúng (soát: "ghép sai") |
| bison n1002 | B5186FA | 1 | khoá mất | như trên | ra đúng |
| genlitec n166 / 168 | DE2V1250(2V95) | 8 | 11,5 → null | `Max. Output (KW) \| 10.5 \| 11.5 \| 11.5 \| 12.5 \| 15.5 \| 16.5`, tần số 50/60 xen kẽ | số cũ là ô 60 Hz của DE2V1000 (thật 15,5 / 16,5): ra ĐÚNG |
| genlitec n166 / 168 | **DE2V920(2V88)** | 6 | 10,5 → null | cùng bảng | **số cũ ĐÚNG** (50 Hz = 10,5); mất do K2 |
| genlitec n166 / 168 | **DE2V1000(2V92)** | 8 | 11,5 → null | cùng bảng | **số cũ ĐÚNG** (50 Hz = 11,5); mất do K2 |
| xinhengxin n104 | **192F** | 5 | 6 → null | `Rated output(KW) \| 6 \| 6.5 \| 7 \| 7.5`, `Frequency \| 50\|60\|50\|60` | **số cũ ĐÚNG** (DG8500SE 50 Hz = 6); mất do K2 |
| xinhengxin n104 | 195F | 5 | 6,5 → null | cùng bảng | số cũ là ô 60 Hz của DG8500SE (thật 7 / 7,5): ra đúng |
| yongcai n135 / 143 | **QC380D** | 2 | 10 → null | `Standby Power Output (kw) \| 10 \| 12 \| 11 \| 13.2 \| 14 \| 17 \| 17 \| 20` (8 ô / 4 model), `Rated Speed \| 1500\|1800\|…` | **số cũ ĐÚNG** (50 Hz = 10); mất do K2 |
| yongcai n135 / 143 | QC385D | 2 | 12 → null | cùng bảng | số cũ là ô 60 Hz của QC380D (thật 11 / 13,2): ra đúng |
| yongcai n135 / 143 | QC480D | 6 | 11 → null | cùng bảng | số cũ là ô 50 Hz của QC385D (thật 14 / 17): ra đúng |
| yongcai n135 / 143 | N485D | 11 | 13,2 → null | cùng bảng | số cũ là ô 60 Hz của QC385D (thật 17 / 20): ra đúng |

Tổng: 49 dòng ra vì số cũ SAI nguồn; **21 dòng (genlitec 14, xinhengxin 5, yongcai 2) ra dù số cũ đúng** (K2, cột ghi `ĐÚNG-MẤT` trong TSV). Khớp kỳ vọng soát: bison n113, genlitec DE2V, xinhengxin 192F / 195F, yongcai QC / N ra `all`. 12 lượt có dòng ra thuần.

## 3. `dropped` (13 lượt, Δ ≤ 0)

Khác lượt 18 (Δ`dropped` = ra − vào): ở đây dòng không chuyển sang `dropped` mà biến mất khỏi ứng viên; ngược lại 31 dòng vốn bị loại ở gốc (bison B5178F(E) / B5186F(E) / B5186FA, yongcai QC380D / QC385D / QC480D / N485D, mwm V12K1) nay không còn trong `dropped` vì bản ghi mất hoặc mất công suất. Đã chạy lại `candidates` ở cả hai cây cho cả 13 lượt: 0 dòng thêm vào `dropped`; mọi dòng mất đều thuộc khoá đổi ở danh mục.

## 4. Các điểm khác trong kỳ vọng của phiên soát (không đổi điểm / hạng top 30)

- **KTA19G3A, 6LTAA89G2**: danh mục thêm đúng 1 phiếu `cyl=6` (kanpor n114 "康明斯 400-536kw" và n102 "180-260kw"; phiếu `bore`, `disp`, `compr` cũng có) cho mỗi khoá; xi lanh thắng đổi `null → "6"` ở `build()`. `modelFacts` của hai khoá **y hệt** gốc (đã có ≥ 60 phiếu `cyl=6` của NCC khác, loại fact không đổi) → 0 đổi điểm.
- **mwm n1040 khí V12 / V16** (1.000–1.560 kW): danh mục đổi (V12K1 1125 → 1000 kW; dòng 1560 kW → null; khối lượng 11,7 → 11,2 t; đúng nguồn theo soát). Ảnh hưởng đo được: 1 dòng V12K1 mất khỏi `dropped` (gói 1.500 kW, lý do cũ `fuel`); không dòng nào đổi ở top / `all`.
- **gtl PWUG15, changchai M403 / n2001, mhiet S6B3…**: 0 dòng đổi ở top 30 và `all` (đổi ở danh mục nhưng điểm / hạng top không chạm).
- Chỉ đổi hạng: 12.893 dòng `all` ở 152 lượt, tất cả là dịch chuyển do dòng ra / đổi khoá (không hoà điểm đảo thứ tự).

## Phân loại cơ chế (tổng)

| Nhóm | Dòng-lượt | Cơ chế |
|---|---:|---|
| Ra do bản ghi đổi (công suất → null / khoá mất) | 70 | trực tiếp (#1313) |
| Ra + vào đổi khoá đầu phát changchai | 141 + 141 | trực tiếp (#1313) |
| Đổi điểm | 0 | — |
| Chỉ đổi hạng `all` | 12.893 | hệ quả (dịch chuyển do 70 ra / 141 đổi khoá) |
| Top 30 | 0 | — |

## Cách đo và kiểm

Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist|--bidhist <tệp>`: gốc 3.283 s, nhánh 3.297 s, hai cây song song, 0 lượt lỗi, RAM đỉnh 2,4–2,5 GB. Khoá dòng = NCC | động cơ | đầu phát | khoá chữ dòng; so ĐA TẬP (thêm số lần xuất hiện thứ n). Cơ chế: so danh mục (`CAT.build` mọi khoá động cơ / đầu phát / tổ máy, từng bản ghi nguồn kể cả công suất, thông số, hãng) và `modelFacts` (mọi khoá) giữa hai cây; dòng ra / vào "trực tiếp" khi bản ghi của chính NCC đó đổi. Với 12 + 2 lượt có dòng ra / `dropped` đổi chạy lại `candidates` cho cả hai cây (lấy `dropped` + `ruled`). Số nguồn đối chiếu bằng tay với `suppliers/sources/{yongcai-elecmama/135,genlitec/166,xinhengxin-fujian/104,bison-zhejiang/113,changchai/2003}.md`. Giới hạn: `modelFacts` đo ở origin `all`; nhóm xuất xứ nhỏ không đo riêng; không chạy test (đã có ở `soat-1313.md`). Script phân tích ngoài repo; tệp thô không commit.
