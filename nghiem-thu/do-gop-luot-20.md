# Đo gộp lượt 20: PR #1316 (sua-gia-tri-sai-67), gốc = merge-base 9d54d808

Phiên ĐO, 03/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, ô nguồn `suppliers/cn`. Cách đo như lượt 19 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng `suppliers/cn` của từng cây, chung MỘT tệp bidhist tải 03/12/2026 02:21:21 UTC: 1.623 doc, 877 gói, 996 lượt, 436 NCC; `GENBID_STD_ENGINE` không đặt). Không sửa mã, không merge. TSV: `do-gop-luot-20-pr.tsv` (top 30: chỉ có dòng tiêu đề, 0 dòng đổi), `do-gop-luot-20-all.tsv` (2 dòng VÀO của `all`).

## Kết luận

**MERGE ĐƯỢC về số đo**: top 30 0 lượt đổi; 0 chưa giải thích; 0 lượt lỗi; 0 dòng đổi điểm; 0 dòng RA.

| | Kết quả |
|---|---|
| SHA gốc | `9d54d808f7f2682772a9d07efe1bf98d79835de0` (merge-base của `origin/main` e0ba3716 và nhánh); cây gốc KHÔNG gộp main mới |
| SHA đo | `4cab1bb6dd5c1153a478b35021f4713cdf2a134f` (đầu `sua-gia-tri-sai-67`, PR #1316) |
| **Top 30** | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng trong top) |
| `all` | **2 lượt** đổi: 0 ra, **2 vào**, 0 đổi điểm; 50 lượt chỉ đổi hạng (dòng vào chen vào, 0 hoà điểm đảo) |
| `dropped` | đổi ở **21 lượt**: 2 lượt giảm 1 (2 dòng depco ra khỏi `dropped` = 2 dòng VÀO của `all`), 19 lượt tăng 1–2 (dòng tecgen n127, mục 2) |
| `rowflag` | 0 lượt đổi |
| `modelFacts` | không so riêng lượt này; hệ quả (điểm) đo trực tiếp: 0 dòng đổi điểm trong cả 996 lượt |
| Chưa giải thích | **0** |

Vì sao top 30 không đổi: hai dòng vào có hạng `all` 1480 và 797, không dòng nào chạm top 30 (danh sách top của mọi 996 lượt y hệt từng khoá, từng thứ tự). 15 trong 18 ca sửa (bore depco ×13, ricardo, wintpower) không đổi tập dòng hay điểm ở bất kỳ lượt nào.

## Câu cần Khoa quyết

Không có. Đề xuất: không có gì chặn về số đo.

## 1. Hai dòng VÀO `all` (cả hai đều ra khỏi `dropped` lý do `cyl`)

Cơ chế **trực tiếp**: `fixspec` depco `cyl` 4 → 6 (SUA_GIA_TRI_SAI_67). Trước: số xi lanh 4 không khớp dung tích nên dòng bị loại (`dropped`, lý do `cyl`); nay 6 xi lanh khớp, dòng thành ứng viên.

| Lượt | Dòng (NCC · model) | Hạng / điểm vào | Ô nguồn (`depco-power`) | Giá trị trong 18 ca |
|---|---|---|---|---|
| IB2400238472#1 | depco n2341 DPK-DDE-200 (BF6M1013EC G1, ITEM DPKDDE200, 60 Hz) | hạng 1480, điểm 114 (top 30 cuối: 268) | `\| Cylinder \| 4 \| Cooling system \| Water-cooling`, dung tích 7.15 | cyl 4 → 6 (mã BF6M = 6 xi lanh; n2373 trang chị em `6 \| 108 X 130 \| 7.15`; waeta-fujian n105 `6L \| 7.14`) |
| IB2400484488#0 | depco n2020 DPK-DW-350 (WP12D317E201, ITEM DPKDW350, 60 Hz, đầu phát DPC314D) | hạng 797, điểm 190 (top 30 cuối: 131) | `\| Cylinder \| 4 \| Cooling system \| Water-cooling`, dung tích 11.596 | cyl 4 → 6 (jianghao-genset n109 `6 \| 125*155 \| 11.596`; shanhua n1028 `6 \| 126 × 155`) |

Lưu ý điểm 190 > 131 mà không vào top: danh sách `top` không phải 30 dòng đầu của `all` (đã kiểm: `top` ≠ `all[0..30]` ở cả hai lượt); chỉ nêu số đo, không giải thích thêm cách chọn top. Top y hệt gốc theo từng khoá.

## 2. `dropped` tăng ở 19 lượt: dòng tecgen n127 (cơ chế trực tiếp: COLUMN_SPAN)

19 lượt có thêm 1 (hoặc 2, khi cả Y4102D lẫn Y4105D) dòng `tecgen-fujian` trong `dropped`: Y4105D / Y4102D, dòng `RATE CURRENT(A) | 566 | 694 | PRIME POWER | 25KW/31KVA | 30KW/38KVA | STA…`. Lý do loại: `band`, `compr` (mỗi lượt cả hai model), `cyl`, `maxDisp`, `band+compr`; cùng lý do với dòng cùng khoá đã bị loại ở gốc (số đếm 1 → 2). Nguồn: bảng n127 `TG34YD | TG34YDS | TG41YD | TG41YDS` + `Open | Silent | Open | Silent`, hai ô giá trị mỗi dòng; gốc đưa ô i cho model i (TG34YDS nhận cột của TG41), nay TG34YD + TG34YDS = cột 1 (Y4102D, 25 kW / 31 kVA), TG41YD + TG41YDS = cột 2 (Y4105D, 30 kW / 38 kVA). Hai model Silent thành ứng viên riêng và bị loại bằng đúng các luật đang loại model Open. Chạy lại `candidates` ở cả hai cây cho 21 lượt, đối chiếu từng dòng `dropped` theo khoá: chỉ đúng các chênh lệch trên (2 depco −1, tecgen +1/+2); 0 dòng khác. Không dòng tecgen nào vào hoặc ra `all`.

## 3. Phân loại 18 ca sửa ↔ ảnh hưởng đo được

| Ca | Số | Ảnh hưởng ở top 30 / `all` |
|---|---:|---|
| depco cyl 4 → 6 (n2341, n2020) | 2 | 2 dòng VÀO `all` (mục 1) |
| depco bore (n2622, n2051, n2064, n2544, n2621, n2265, n2271–2274, n2270, n2165, n2166) | 13 | 0 (bore không vào điểm / bộ lọc ứng viên) |
| ricardo n103 495ZD "36/49/1500" → 36 kW, 1500 rpm | 1 | 0 |
| tecgen n127 TG34YDS (COLUMN_SPAN) | 1 | `dropped` +1/+2 ở 19 lượt (mục 2) |
| wintpower n105 WT-YTO261 bỏ `fuel` | 1 | 0 |

## Tiến trình
Hai lần đo chạy song song, mỗi lần ~51 phút, 0 lượt lỗi; 2 lần chạy lại 21 lượt `dropped` đã xong. Không còn tiến trình nền.
