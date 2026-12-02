# Gán theo vị trí cột, lượt 2: gộp main + ngoại lệ ô gộp (K1–K4 Khoa 02/12/2026)
- **PR nháp #1313** (https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1313), nhánh `gan-theo-vi-tri-cot` đầu `8b55919b` (merge c1e4b644 + main 16e7dff5). Không merge.
- **Gộp main**: xung đột duy nhất ở `web/catalog.js` khối `if (sk)` của `fromLabelTable`: main (#1303) thêm `comboSpecs` + ghép dòng hành trình
  (`pendBS`) đọc theo THỨ HẠNG ô (`sv`); nay đọc theo cặp `[cột, ô]` của `cellsAt` (`svAt`), và dòng hành trình chỉ ghép khi cùng các cột với dòng
  đường kính. Mọi khối ngoại lệ / act của main (CHANGCHAI_COT, DONG_NGHI_SAI, COT_CHEP_LECH, DISP_285…) giữ nguyên.
- **Ngoại lệ `MERGED_CELL_TO`** (NCC + n + dòng nguyên văn + model [+ `cell`]; hook ở `unplaced`, dòng dựng lại rộng bằng dòng model, chỉ cột đó):
  yunnei n104 YN25PLUS 90×98.2 / 2.499; n106 D30TCIF 95×105 / 2.977; gtl n105 PWUG15 prime 15 kW (điện áp 460, khối lượng 705 vẫn không đọc);
  **changchai n2003 4G33** ô đầu của 3 dòng 2–3 ô (4-95×115 → xi lanh 4 + 95 × 115, 3.26 L, dầu 9) — không có trong brief: giữ quyết định
  CHANGCHAI_COT của main (Khoa 02/12 "chỉ model đứng đầu giữ số", 2 test của main đỏ nếu bỏ) theo câu "xung đột thì giữ phần của cả hai".
- **So MỌI bản ghi** (`fromSupplier` + `gensetsOf`, main 16e7dff5 ↔ nhánh, cùng `cn/`): 66.675 → 66.666; 59 đổi (144 trường), 24 mất, 15 thêm (đổi
  khoá: tổ máy về đúng cột), **28 bảng / 12 NCC**; `gensetsOf` 0 đổi. Mọi dòng có lý do ở `.tsv` (315 dòng, 0 dòng thiếu lý do).
- **spec-diff**: 64.975 → 64.966, 74 đổi, 9 mất, 0 thêm, 28 bảng / 12 NCC; đảo vai 0 → 0; note "không xếp được" 0 → 333, "ngoại lệ ô gộp" 0 → 8.
- **build()**: giá trị thắng đổi **2**: KTA19G3A, 6LTAA89G2 xi lanh `null → "6"` (kanpor n114 / n102 cột đầu nay đọc "缸数 | QTY | 6", đúng: một phiếu
  thêm đưa số đông đủ ngưỡng). 6 khoá mất (bison B5178F(E), B5186F(E), B5186FA; changchai đầu phát 162G, 182J, 182K). Hãng đổi 0. 124 mục chỉ đổi phiếu.
- **Đối chiếu báo cáo cũ** (main 155604fa: 30 bảng / 13 NCC, spec-diff 76 đổi / 9 mất, 66.700 → 66.691, 0 thắng đổi): bảng / NCC / đổi chênh đúng
  bằng yunnei n104 / n106 (2 bảng, 2 bản ghi, 1 NCC) nay y main nhờ ngoại lệ; gtl còn trong danh sách (điện áp / khối lượng). Tổng bản ghi lệch
  25 do main đã đổi `cn/` / bộ đọc (#1300–#1309), số mất vẫn 9. Thắng 0 → 2: main mới có thêm phiếu / ngoại lệ ở các khoá đó (chưa truy từng PR).
  "304 giá trị" cũ đếm theo giá trị của bảng; ở đây đếm theo trường bản ghi (144) — hai cách đếm khác nhau, không so trực tiếp.
- **Đã chạy**: `node --test suppliers/*.test.mjs` 2.285 / 0; `web/test/*.test.mjs` 238 / 0; verify 0 lỗi; quality --check không xấu đi. CI: xem
  trạng thái. **Chưa**: Playwright, `do-gop` top 30 (PR đụng công suất / đầu phát / tổ máy của đường cũ → điều phối đo), spec_std.
- **Câu cần Khoa**: (Q-a) changchai n2003 4G33: giữ ngoại lệ (đề xuất **giữ**, là quyết định 02/12 của chính Khoa) hay bỏ cho thống nhất với K1?
- Tệp: `nghiem-thu/gan-theo-vi-tri-cot-2.tsv` (loại, khoá, trường, trước, sau, lý do).

## Chi tiết theo bảng (main → nhánh)
| NCC n | trường / bản ghi | lý do |
|---|--:|---|
| changchai 2003 | 28 trường + 6 mất / 6 thêm (đầu phát đổi khoá) | về đúng cột; ô gộp / Q3b không đọc; 4G33 giữ 4 số qua ngoại lệ |
| changchai 2001 | 11 mất / 5 thêm | M403… về đúng tổ máy; 6 bản ghi đầu phát mất (dòng 7 ô / 5 tổ máy) |
| mwm 1040 | 15 | V12 K1 khối lượng 11,200; TCG 2020 trên cột đơn vị |
| cameo 124 | 13 | kích thước theo vị trí; tiêu hao / giờ chạy 10 ô / 5 model |
| yongcai 135 / 143 / 145 | 12 / 12 / 4 | Q3b (K2, K3) |
| genlitec 166 / 168 | 9 / 9 | Q3b 50 / 60 Hz (K2) |
| bison 113 / 1002 | 9 / 3 mất | Q3b; dòng động cơ 5 ô / 6 cột |
| kanpor ×9 | 9 | + xi lanh cột đầu |
| xinhengxin 101 / 102 / 104 | 6 / 4 / 7 | Q3b + Q3a |
| mingbang 102 | 7 | Q3b |
| mhiet 105 | 4 mất / 4 thêm | đúng cột (tổ máy về đúng động cơ) |
| gtl 105, slong 106 | 2, 2 | Q3a (điện áp, khối lượng; điện áp, AVR) |

## Bẫy đã ghi `web/CLAUDE.md`
- Khối đọc theo dòng của main dùng `sv` (thứ hạng) phải đổi sang `svAt` khi gộp; model của ngoại lệ tìm ở MỌI dòng rộng bằng dòng model (dòng động
  cơ "| 柴油机型号 | 4G33 | …" không phải dòng model đầu).
